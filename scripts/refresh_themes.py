"""Change only the theme of a complete, previously published site."""
import json
import os
from pathlib import Path
import re
import sys

from scripts.install_club_themes import PAGES, install
from scripts.fetch_mirror import VIEWS

THEME_TAGS = re.compile(
    rb'(?:<!--club-album-->.*?<!--/club-album-->)?'
    rb'<link data-club-themes="([a-f0-9]{20})" rel="stylesheet" href="club/themes.css\?v=\1">'
    rb'<script src="club/themes.js\?v=\1"></script>(?=</head>)'
)


def refresh(out, live, commit, run_id):
    marker = out / 'sync-status.json'
    snapshot = json.loads(marker.read_bytes())
    if any(not snapshot.get(k) or snapshot[k] != live.get(k)
           for k in ('source_commit', 'published_at', 'run_id')):
        raise ValueError('The snapshot is not the currently published data')
    pages = {p: p.read_bytes() for p in out.glob('*.html') if PAGES.fullmatch(p.name)}
    required = {out / (name + '.html') for name in ['index', *VIEWS]}
    if not required.issubset(pages) or not (pages.keys() - required):
        raise ValueError('Incomplete snapshot')
    if pages[out / 'home.html'] != pages[out / 'index.html']:
        raise ValueError('Inconsistent landing page')
    originals = {}
    versions = set()
    for page, data in pages.items():
        matches = THEME_TAGS.findall(data)
        if len(matches) != 1:
            raise ValueError('Expected one existing theme per page')
        versions.update(matches)
        originals[page] = THEME_TAGS.sub(b'', data)
    if len(versions) != 1:
        raise ValueError('Inconsistent theme versions')
    for page, html in originals.items():
        page.write_bytes(html)
    if install(out) != len(pages):
        raise ValueError('Not all pages updated')
    for page, html in originals.items():
        if THEME_TAGS.sub(b'', page.read_bytes()) != html:
            raise ValueError('Page content changed')
    # Data age and provenance must remain intact for the mirror watchdog.
    snapshot['theme'] = {'source_commit': commit, 'run_id': run_id}
    marker.write_text(json.dumps(snapshot), encoding='utf-8')


if __name__ == '__main__':
    refresh(Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_bytes()),
            os.environ['GITHUB_SHA'], os.environ['GITHUB_RUN_ID'])
