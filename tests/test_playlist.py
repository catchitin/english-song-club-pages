import json
from pathlib import Path
import tempfile
import unittest

from scripts.install_club_themes import SITE, install_playlist, playlist_rows, track_code


ROW = dict(m='測試', song='Demo - Artist', s='2026 Q4', w='W1',
           link='https://example.org/song?a=1&b=2', note='private words')
PLAYER = ('<style>\n.club-audio{color:red}</style><script>'
          'const test="a.plink club-work-player";</script>')


class PlaylistTests(unittest.TestCase):
    def test_stable_song_id(self):
        self.assertEqual(track_code(ROW), '2SXGEhHq')
        self.assertEqual(track_code(dict(ROW, link='https://example.org/new', song=' Demo - Artist  ')),
                         track_code(ROW))
        self.assertNotEqual(track_code(dict(ROW, w='W2')), track_code(ROW))
        self.assertRaisesRegex(ValueError, 'Ambiguous', playlist_rows, [ROW, ROW])

    def test_only_public_links_and_escaped_credits(self):
        for bad in ('', None, 'http://example.org/', 'javascript:1', 'https://x@example.org/',
                    'https://example.org/ bad', 'https://[', 'https://localhost/', '//example.org'):
            with self.subTest(link=bad):
                self.assertEqual(playlist_rows([dict(ROW, link=bad)]), '')
        html = playlist_rows([dict(ROW, song='</template><img> - Test', m='A & B')])
        self.assertNotIn('private words', html)
        self.assertNotIn('<img>', html)
        self.assertIn('A &amp; B 翻唱 · Test', html)
        self.assertIn('&lt;/template&gt;', html)
        self.assertIn('href="https://example.org/song?a=1&amp;b=2"', html)

    def test_album_totals_only_count_valid_public_links(self):
        counts = {}
        playlist_rows([ROW, dict(ROW, link=''), dict(ROW, link='javascript:0')], counts=counts)
        self.assertEqual(counts, {ROW['m']: 1})

    def test_static_page_keeps_only_shared_player_and_public_credits(self):
        with tempfile.TemporaryDirectory() as folder:
            out = Path(folder)
            songs = out / 'songs.html'
            source = out / 'songs-data.js'
            page = out / 'mix/index.html'
            source.write_text('var D=' + json.dumps([ROW]) + ';\n', 'utf-8')
            songs.write_text('unrelated' + PLAYER + '<script>unrelated</script>', 'utf-8')
            install_playlist(out, SITE)
            html = page.read_text('utf-8')
            self.assertEqual(html.count(PLAYER), 1)
            self.assertIn('data-id="2SXGEhHq"', html)
            self.assertNotRegex(html, r'unrelated|private words|localStorage|sessionStorage|<!--\w+-->')
            source.write_text('var D=[];', 'utf-8')
            install_playlist(out, SITE)
            self.assertNotIn('2SXGEhHq', page.read_text('utf-8'))
            for bad in ('', PLAYER + PLAYER):
                songs.write_text(bad, 'utf-8')
                self.assertRaisesRegex(ValueError, 'player', install_playlist, out, SITE)
