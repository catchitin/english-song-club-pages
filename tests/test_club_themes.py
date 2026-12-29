import json
import tempfile
import unittest
from pathlib import Path

from scripts.install_club_themes import install
from scripts.fetch_mirror import VIEWS
from scripts.refresh_themes import refresh, THEME_TAGS


HEAD = b'<!DOCTYPE html><html><head><link rel="stylesheet" href="style.css"></head>'
BODY = (b'<body><div id="th"><button id="th-light"></button><button id="th-dark"></button></div>'
        b'<div id="nav"></div><div id="list"></div><script>var D=[];</script></body></html>')


class LookPreviewTest(unittest.TestCase):
    def test_look_preview_has_no_ballot_prompt(self):
        root = Path(__file__).resolve().parents[1]
        looks = root / 'static' / 'looks'
        page = (looks / 'index.html').read_text(encoding='utf-8')
        script = (looks / 'gallery.js').read_text(encoding='utf-8')
        entry = (root / 'site' / 'themes.js').read_text(encoding='utf-8')
        self.assertIn('英唱小幫手｜造型預覽', page)
        self.assertIn('小幫手造型預覽', entry)
        self.assertIn('looks/?from=more', entry)
        self.assertIn('我的資料', page)
        self.assertIn('換造型', page)
        self.assertNotRegex(page + script + entry, r'造型票選|群組投[ 票]|回 LINE 投票|記錄選票')
        self.assertIn('/looks/img/looks-preview.jpg', page)
        self.assertTrue((looks / 'img' / 'looks-preview.jpg').is_file())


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
        for i in (15, 16):
            (self.out / 'looks/img/garden' / f'symbol-{i}.svg').touch()
        for i in (1, 4, 5, 6, 8, 9, 11, 12, 15, 16, 17):
            (self.out / 'looks/img/forest' / f'symbol-{i}.svg').touch()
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
        for art in ('garden', 'forest-boughs', 'forest-stage', 'forest-festoon',
                    'forest-crown', 'forest-band', 'forest-listen', 'forest-meadow',
                    'forest-dog', 'forest-heron', 'forest-cat', 'forest-wagtail',
                    'forest-rabbit-band', 'forest-rabbit-listen', 'forest-rabbit-festoon', 'wagtail'):
            self.assertTrue((self.out / 'club' / (art + '.svg')).is_file())

    def test_export_uses_native_links_without_changing_member_text(self):
        page = self.out / 'home.html'
        base = b',BASE="https://example.org/exec"'
        code = base + b',CAN_SPA=true,HAS_REVIEW=true;(function(){'
        message = b'",CAN_SPA=true,HAS_REVIEW=true;(function(){"'
        page.write_bytes(HEAD + BODY.replace(b'var D=[];', b'var D=' + message + code + b'})()'))
        install(self.out)
        self.assertIn(message + base + b',CAN_SPA=false,HAS_REVIEW=true;', page.read_bytes())

    def test_album_metadata_is_verified_and_refreshable(self):
        page = self.out / 'me-Example%20Name.html'
        original = HEAD + BODY.replace(b'var D=[];', b'var D=[],INITM="Example Name",SCHED=[];')
        page.write_bytes(original)
        install(self.out)
        result = page.read_bytes()
        self.assertEqual(result.count(b'<title>Example Name'), 1)
        self.assertIn(b'property="og:title" content="Example Name', result)
        self.assertEqual(THEME_TAGS.sub(b'', result), original)
        self.assertNotIn(b'og:title', (self.out / 'songs.html').read_bytes())
        self.assertIn(b'album-track', (self.out / 'club/themes.js').read_bytes())
        self.assertIn(b'.album-cover', (self.out / 'club/themes.css').read_bytes())

    def test_mislabelled_member_source_stops_before_install(self):
        page = self.out / 'me-Example%20Name.html'
        page.write_bytes(HEAD + BODY.replace(b'var D=[];', b'var D=[],INITM="Other",SCHED=[];'))
        with self.assertRaisesRegex(ValueError, "Album artist mismatch"):
            install(self.out)
        self.assertEqual((self.out / 'home.html').read_bytes(), HEAD + BODY)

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

    def test_garden_radio_cannot_be_replaced_by_same_named_forest_art(self):
        (self.out / 'looks/img/garden/symbol-16.svg').unlink()
        with self.assertRaisesRegex(ValueError, 'garden/symbol-16'):
            install(self.out)
        self.assertEqual((self.out / 'index.html').read_bytes(), HEAD + BODY)

    def test_stale_generated_head_is_rejected(self):
        install(self.out)
        page = self.out / 'index.html'
        page.write_bytes(page.read_bytes().replace(b'club/themes.js?v=', b'club/themes.js?v=old'))
        with self.assertRaisesRegex(ValueError, 'fresh mirror'):
            install(self.out)

    def prepare_published_pages(self):
        self.marker = self.out / 'sync-status.json'
        self.live = {'published_at': 'original time', 'run_id': '12', 'source_commit': 'original'}
        self.marker.write_text(json.dumps(self.live))
        for page in ['index', *VIEWS, 'me-Test']:
            (self.out / (page + '.html')).write_bytes(HEAD + BODY)
        install(self.out)

    def test_preserves_data_and_age_with_new_look(self):
        self.prepare_published_pages()
        for page in self.out.glob('*.html'):
            html = page.read_bytes()
            page.write_bytes(html.replace(THEME_TAGS.search(html)[1], b'0' * 20))
        refresh(self.out, self.live, 'new', '34')
        data = json.loads(self.marker.read_bytes())
        self.assertEqual(data.pop('theme'), {'source_commit': 'new', 'run_id': '34'})
        self.assertEqual(data, self.live)
        for page in self.out.glob('*.html'):
            self.assertEqual(THEME_TAGS.sub(b'', page.read_bytes()), HEAD + BODY)
            self.assertNotIn(b'0' * 20, page.read_bytes())

    def test_rejects_other_snapshot_or_incomplete_site(self):
        self.prepare_published_pages()
        with self.assertRaisesRegex(ValueError, 'currently published'):
            refresh(self.out, dict(self.live, run_id='other'), 'new', '34')
        (self.out / 'songs.html').unlink()
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            refresh(self.out, self.live, 'new', '34')
        self.assertEqual(json.loads(self.marker.read_bytes()), self.live)
