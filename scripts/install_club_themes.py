"""Attach the site picker to the public mirror, without rewriting GAS rendering or data."""
from base64 import urlsafe_b64encode
import hashlib
from html import escape
import json
from urllib.parse import unquote, urlsplit
from pathlib import Path
import re
import shutil
import sys


SITE = Path(__file__).resolve().parents[1] / "site"
MARKER = b' data-club-themes="'
PAGES = re.compile(r"(?:index|home|songs|board|appreciate|top|themes|hall|rules|more|leave|me-.+)\.html$")
REQUIRED = (b'id="th"', b'id="th-light"', b'id="th-dark"', b'id="nav"', b'id="list"')


def trim_other_views(page, body):
    """Only new multi-page exports can omit the other tabs' inline snapshots."""
    for owner, start, end, empty in (
        ('appreciate', b',REV=', b',LEAVE=', b'null'),
        ('hall', b',MVPW=', b',INITM=', b'{"s":"","w":[]}'),
        ('leave', b',LEAVE=', b',LEAVE_UNAVAILABLE=', b'[]'),
    ):
        # A member's text can include a delimiter. On an unfamiliar layout keep the original.
        if page.stem == owner or body.count(start) != 1 or body.count(end) != 1:
            continue
        before, _, tail = body.partition(start)
        payload, sep, after = tail.partition(end)
        if not sep or not payload.startswith((b'{', b'[')):
            continue
        try:
            json.loads(payload)
        except ValueError:
            continue
        body = before + start + empty + sep + after
    return body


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


def track_code(row):
    """v1 uses the same identity as saved songs, independent of position or URL."""
    identity = (row["m"], row["song"].strip(), row["s"], row["w"])
    raw = json.dumps(identity, ensure_ascii=False).encode()
    return urlsafe_b64encode(hashlib.sha256(raw).digest()[:6]).decode("ascii")


def playlist_rows(data, index=None, counts=None):
    tracks = {}
    for row in data:
        url = (row.get("link") or "").strip()
        if not url or re.search(r'[\s\\\x00-\x1f\x7f]', url):
            continue
        try:
            u = urlsplit(url)
            if u.scheme != "https" or "." not in (u.hostname or "") or "@" in u.netloc or u.port:
                continue
        except ValueError:
            continue
        if counts is not None:
            counts[row['m']] = counts.get(row['m'], 0) + 1
        code = track_code(row)
        if code in tracks:
            raise ValueError("Ambiguous public song ID")
        if index is not None:
            # The weekly page has only recording links, not the full archive.
            # Never guess between two songs that point to the same recording.
            key = hashlib.sha256(url.encode()).hexdigest()[:16]
            index[key] = code if key not in index else None
        title, _, artist = row["song"].strip().partition(" - ")
        credit = row["m"] + " 翻唱" + (" · " + artist if artist else "")
        # Only public credits and validated original links. No reflections or scores.
        tracks[code] = (
            f'<li data-id="{code}"><a class="plink" target="_blank" '
            f'rel="noopener noreferrer" href="{escape(url)}"><span class="credit">'
            f'<strong>{escape(title)}</strong><small>{escape(credit)}</small>'
            '</span></a></li>'
        )
    return "\n".join(tracks.values())


def install_playlist(out, source, counts=None):
    """A single static page. The selection is resolved locally, without a backend."""
    catalog = (out / "songs-data.js").read_text("utf-8").strip()
    if not catalog.startswith("var D=") or not catalog.endswith(";"):
        raise ValueError("Missing public song list")
    index = {}
    rows = playlist_rows(json.loads(catalog[6:-1]), index, counts)
    # Reuse the exact player shipped with this batch of public song pages.
    songs = (out / "songs.html").read_text("utf-8")
    player = re.findall(r'<style>\s*\.club-audio\{[^<]*</style><script>.*?</script>', songs, re.S)
    if len(player) != 1 or "club-work-player" not in player[0] or "a.plink" not in player[0]:
        raise ValueError("Missing public inline player")
    assets = {
        "TRACKS": rows, "PLAYER": player[0],
        "STYLE": (source / "playlist.css").read_text("utf-8"),
        "SCRIPT": (source / "playlist.js").read_text("utf-8"),
    }
    template = (source / "playlist.html").read_text("utf-8")
    page = re.sub(r'<!--(\w+)-->', lambda m: assets[m[1]], template)
    dest = out / "mix"
    dest.mkdir(exist_ok=True)
    (dest / "index.html").write_bytes(page.encode())
    return index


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
    # Only ship names with a published album. Lightweight pages need no song list.
    counts = {}
    catalog = install_playlist(out, source, counts) if (out / "songs-data.js").is_file() else {}
    names = sorted((unquote(p.stem[3:]) for p in out.glob('me-*.html')), key=str.casefold)
    albums = json.dumps([[name, counts.get(name, 0)] for name in names]).encode()
    keys = json.dumps(catalog, separators=(',', ':'), sort_keys=True).encode()
    extras = {
        controller: b"\n".join(((source / "library.js").read_bytes().replace(b"/*TRACK_INDEX*/{}", keys),
                                (source / "browse.js").read_bytes())),
        style: b"\n".join(((source / "library.css").read_bytes(), (source / "browse.css").read_bytes())),
    }
    digest = hashlib.sha256(b"\x00".join([*(p.read_bytes() for p in assets), *extras.values(), albums])).hexdigest()[:20]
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
        body, switched = re.subn(rb'(?<=/exec"),CAN_SPA=true(?=,HAS_REVIEW=(?:true|false);\(function\(\)\{)',
                                 b',CAN_SPA=false', body, count=1)
        if switched:
            body = trim_other_views(page, body)
        changes[page] = head + album_head(page, body) + tags + end + body
    dest = out / "club"
    dest.mkdir(exist_ok=True)
    for asset in assets:
        if asset in (style, controller):
            # Keep the same two requests and cache key across old and new pages.
            extra = source / ("album" + asset.suffix)
            content = asset.read_bytes()
            if asset == controller:
                content = content.replace(b'/*PUBLISHED_ALBUMS*/[]', albums)
            (dest / asset.name).write_bytes(b"\n".join((content, extra.read_bytes(), extras[asset])))
        elif asset.suffix == ".svg":
            shutil.copyfile(asset, dest / asset.name)
    for page, data in changes.items():
        page.write_bytes(data)
    print(f"Verified site themes {digest} on {len(pages)} pages")
    return len(changes)


if __name__ == "__main__":
    install(sys.argv[1] if len(sys.argv) > 1 else "out")
