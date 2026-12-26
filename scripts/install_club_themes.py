"""Attach the site picker to the public mirror, without rewriting GAS rendering or data."""
import hashlib
from pathlib import Path
import re
import shutil
import sys


SITE = Path(__file__).resolve().parents[1] / "site"
MARKER = b' data-club-themes="'
PAGES = re.compile(r"(?:index|home|songs|board|appreciate|top|themes|hall|rules|more|leave|me-.+)\.html$")
REQUIRED = (b'id="th"', b'id="th-light"', b'id="th-dark"', b'id="nav"', b'id="list"')


def install(out, source=SITE):
    out = Path(out)
    style = source / "themes.css"
    controller = source / "themes.js"
    for theme in ("garden", "forest"):
        for name in ("avatar", "profile-1", "item-0", "item-1", "item-2"):
            if not (out / "looks" / "img" / theme / (name + ".webp")).is_file():
                raise ValueError(f"Missing club artwork: {theme}/{name}")
    # Update the pair together. The path stays valid for older pages cached on mobile.
    digest = hashlib.sha256(style.read_bytes() + b"\x00" + controller.read_bytes()).hexdigest()[:20]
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
        changes[page] = head + tags + end + body
    dest = out / "club"
    dest.mkdir(exist_ok=True)
    for asset in (style, controller):
        shutil.copyfile(asset, dest / asset.name)
    for page, data in changes.items():
        page.write_bytes(data)
    print(f"Verified site themes {digest} on {len(pages)} pages")
    return len(changes)


if __name__ == "__main__":
    install(sys.argv[1] if len(sys.argv) > 1 else "out")
