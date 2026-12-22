"""Share only byte-identical GAS song lists and styles within one mirror run."""
import hashlib
import json
from pathlib import Path
import sys


DATA_START = b"<script>var D="
STYLE_START = b"<style>"


def asset_url(name, content):
    # The path stays valid for a cached HTML page after the next deployment.
    revision = hashlib.sha256(content).hexdigest()[:20]
    return f"{name}?v={revision}".encode("ascii")


def shared_blocks(songs):
    if songs.count(DATA_START) != 1:
        raise ValueError("Expected a single song list at the start of a script")
    raw = songs.split(DATA_START, 1)[1].decode("utf-8")
    # The text of a song or reflection can itself contain ',V=' or brackets.
    data, end = json.JSONDecoder().raw_decode(raw)
    if not isinstance(data, list) or not raw.startswith(",V=", end) or "</script" in raw[:end].lower():
        raise ValueError("Unexpected GAS song list format")
    css = songs.partition(STYLE_START)[2].partition(b"</style>")
    if not css[0].strip() or not css[1]:
        raise ValueError("Missing shared style in songs.html")
    return raw[:end].encode("utf-8"), css[0]


def split_data_from_html(out_dir):
    out = Path(out_dir)
    songs = (out / "songs.html").read_bytes()
    js_path, css_path = out / "songs-data.js", out / "style.css"
    if DATA_START not in songs and js_path.exists() and css_path.exists():
        # Re-running on already split output must not mask a missing/changed asset.
        if all(asset_url(p.name, p.read_bytes()) in songs for p in (js_path, css_path)):
            return False
    data, css = shared_blocks(songs)
    js = b"var D=" + data + b";\n"
    script = b'<script src="' + asset_url(js_path.name, js) + b'"></script><script>var V='
    style = b'<link rel="stylesheet" href="' + asset_url(css_path.name, css) + b'">'
    js_path.write_bytes(js)
    css_path.write_bytes(css)
    data_pages = style_pages = 0
    for page in out.glob("*.html"):
        original = html = page.read_bytes()
        # Only match the exact shared blocks. Different snapshots, D=[], custom
        # styles and scripts with setup code ahead of D keep their own content.
        if html.count(DATA_START) == 1 and DATA_START + data + b",V=" in html:
            html = html.replace(DATA_START + data + b",V=", script, 1)
            data_pages += 1
        if STYLE_START + css + b"</style>" in html:
            html = html.replace(STYLE_START + css + b"</style>", style, 1)
            style_pages += 1
        if html != original:
            page.write_bytes(html)
    print(f"Shared songs on {data_pages} pages and styles on {style_pages} pages")
    return True


if __name__ == "__main__":
    split_data_from_html(sys.argv[1] if len(sys.argv) > 1 else "out")
