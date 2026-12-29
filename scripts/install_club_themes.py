"""Attach the site picker to the public mirror, without rewriting GAS rendering or data."""
import hashlib
from html import escape
import json
from urllib.parse import unquote
from pathlib import Path
import re
import shutil
import sys


SITE = Path(__file__).resolve().parents[1] / "site"
MARKER = b' data-club-themes="'
PAGES = re.compile(r"(?:index|home|songs|board|appreciate|top|themes|hall|rules|more|leave|me-.+)\.html$")
REQUIRED = (b'id="th"', b'id="th-light"', b'id="th-dark"', b'id="nav"', b'id="list"')


def album_head(page, body):
    """Label only a verified static member page. Never use a URL parameter as the artist."""
    if not page.name.startswith("me-"):
        return b""
    marker = re.search(rb',INITM=("(?:[^"\\]|\\.)*"),SCHED=', body)
    if not marker:
        return b""
    name = json.loads(marker[1])
    if not name or name != unquote(page.stem[3:]):
        raise ValueError("Album artist mismatch")
    title = escape(name + " 的翻唱作品集｜英唱小幫手")
    return (f'<!--club-album--><title>{title}</title><meta property="og:title" content="{title}">'
            '<meta property="og:type" content="website">'
            '<meta property="og:image" content="https://catchitin.github.io/english-song-club-pages/looks/img/garden/profile-1.webp">'
            '<meta property="og:description" content="聽聽我的翻唱，讀讀每首歌背後的故事。">'
            '<!--/club-album-->').encode()


def install(out, source=SITE):
    out = Path(out)
    style = source / "themes.css"
    controller = source / "themes.js"
    for theme in ("garden", "forest"):
        for name in ("avatar", "profile-1", "item-0", "item-1", "item-2"):
            if not (out / "looks" / "img" / theme / (name + ".webp")).is_file():
                raise ValueError(f"Missing club artwork: {theme}/{name}")
    for icon in set(re.findall(rb"looks/img/([a-z-]+/symbol-[0-9]+\.svg)", style.read_bytes())):
        if not (out / "looks" / "img" / icon.decode()).is_file():
            raise ValueError(f"Missing club artwork: {icon.decode()}")
    art = ("garden.svg", "forest-boughs.svg", "forest-stage.svg", "forest-festoon.svg",
           "forest-crown.svg", "forest-band.svg", "forest-listen.svg", "forest-meadow.svg",
           "forest-dog.svg", "forest-heron.svg", "forest-cat.svg", "forest-wagtail.svg",
           "forest-rabbit-band.svg", "forest-rabbit-listen.svg", "forest-rabbit-festoon.svg",
           "wagtail.svg")
    assets = (style, controller, source / "album.js", source / "album.css", *(source / name for name in art))
    digest = hashlib.sha256(b"\x00".join(p.read_bytes() for p in assets)).hexdigest()[:20]
    tags = (f'<link data-club-themes="{digest}" rel="stylesheet" href="club/themes.css?v={digest}">'
            f'<script src="club/themes.js?v={digest}"></script>').encode()
    changes = {}
    pages = [html for html in out.glob("*.html") if PAGES.fullmatch(html.name)]
    if not pages:
        raise ValueError("Missing public pages")
    for page in pages:
        data = page.read_bytes()
        head, end, body = data.partition(b"</head>")
        if not end or not all(body.count(key) == 1 for key in REQUIRED):
            raise ValueError(f"Unexpected public layout: {page.name}")
        if MARKER in head:
            if head.count(MARKER) != 1 or tags not in head:
                raise ValueError(f"Rebuild {page.name} from fresh mirror HTML")
            continue
        # Pages has a real HTML document per view. The GAS in-frame handler otherwise
        # cancels those links and swaps content without updating URL or history.
        body = re.sub(rb'(?<=/exec"),CAN_SPA=true(?=,HAS_REVIEW=(?:true|false);\(function\(\)\{)',
                      b',CAN_SPA=false', body, count=1)
        changes[page] = head + album_head(page, body) + tags + end + body
    dest = out / "club"
    dest.mkdir(exist_ok=True)
    for asset in assets:
        if asset in (style, controller):
            # Keep the same two requests and cache key across old and new pages.
            extra = source / ("album" + asset.suffix)
            (dest / asset.name).write_bytes(asset.read_bytes() + b"\n" + extra.read_bytes())
        elif asset.suffix == ".svg":
            shutil.copyfile(asset, dest / asset.name)
    for page, data in changes.items():
        page.write_bytes(data)
    print(f"Verified site themes {digest} on {len(pages)} pages")
    return len(changes)


if __name__ == "__main__":
    install(sys.argv[1] if len(sys.argv) > 1 else "out")
