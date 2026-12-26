import tempfile
import unittest
from pathlib import Path

from scripts.install_club_themes import install


HEAD = b'<!DOCTYPE html><html><head><link rel="stylesheet" href="style.css"></head>'
BODY = (b'<body><div id="th"><button id="th-light"></button><button id="th-dark"></button></div>'
        b'<div id="nav"></div><div id="list"></div><script>var D=[];</script></body></html>')


class ClubThemesTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.out = Path(temp.name)
        for theme in ('garden', 'forest'):
            base = self.out / 'looks' / 'img' / theme
            base.mkdir(parents=True)
            for asset in ('avatar', 'profile-1', 'item-0', 'item-1', 'item-2'):
                (base / (asset + '.webp')).touch()
        for page in ('index', 'home', 'songs', 'leave', 'appreciate', 'me-Example%20Name', 'looks/index'):
            (self.out / (page + '.html')).write_bytes(HEAD + BODY)

    def test_only_club_views_receive_the_same_cached_pair(self):
        self.assertEqual(install(self.out), 6)
        for page in self.out.glob('*.html'):
            html = page.read_bytes()
            self.assertEqual(html.count(b'club/themes.css?v='), 1)
            self.assertEqual(html.count(b'club/themes.js?v='), 1)
            self.assertTrue(html.endswith(BODY))
        self.assertEqual((self.out / 'looks/index.html').read_bytes(), HEAD + BODY)
        self.assertEqual(install(self.out), 0)
        self.assertTrue((self.out / 'club/themes.css').is_file())
        self.assertTrue((self.out / 'club/themes.js').is_file())
        for art in ('garden', 'forest-boughs', 'forest-stage', 'forest-festoon', 'forest-songbird', 'forest-crown'):
            self.assertTrue((self.out / 'club' / (art + '.svg')).is_file())

    def test_missing_hook_stops_before_modifying_pages(self):
        (self.out / 'leave.html').write_bytes(HEAD + BODY.replace(b'th-light', b'new-btn'))
        with self.assertRaisesRegex(ValueError, 'Unexpected public layout'):
            install(self.out)
        self.assertEqual((self.out / 'home.html').read_bytes(), HEAD + BODY)

    def test_missing_art_stops_the_release(self):
        (self.out / 'looks/img/forest/profile-1.webp').unlink()
        with self.assertRaisesRegex(ValueError, 'Missing club artwork'):
            install(self.out)
        self.assertEqual((self.out / 'index.html').read_bytes(), HEAD + BODY)

    def test_stale_generated_head_is_rejected(self):
        install(self.out)
        page = self.out / 'index.html'
        page.write_bytes(page.read_bytes().replace(b'club/themes.js?v=', b'club/themes.js?v=old'))
        with self.assertRaisesRegex(ValueError, 'fresh mirror'):
            install(self.out)
