import hashlib
import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location(
    "split_songs_data", Path(__file__).parents[1] / "scripts/split_songs_data.py"
)
split = importlib.util.module_from_spec(spec)
spec.loader.exec_module(split)


class SplitSongsDataTests(unittest.TestCase):
    data = '[{"s":"2026 Q4","m":"Member","song":"A,V=曲名 ]","refl":"\\\"歌詞\\\""}]'
    css = ":root{--bg:#070c18;--tx:#fff;}\r\n/* 樣式 */"

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.out = Path(temp.name)
        self.songs = self.page("songs")

    def page(self, name, data=None, css=None, prefix=""):
        body = (
            f'<!doctype html><html><head><style>{css or self.css}</style></head>'
            f'<body><script>{prefix}var D={data or self.data},V="{name}",MEMBERS=["Member"];'
            'console.log(V);</script></body></html>'
        ).encode()
        (self.out / f"{name}.html").write_bytes(body)
        return body

    def test_round_trip_preserves_inline_code_and_data_exactly(self):
        pages = {"songs": self.songs, "hall": self.page("hall"), "me-Member": self.page("me-Member")}
        self.assertTrue(split.split_data_from_html(self.out))
        js = (self.out / "songs-data.js").read_bytes()
        css = (self.out / "style.css").read_bytes()
        self.assertEqual(js, f"var D={self.data};\n".encode())
        self.assertEqual(css, self.css.encode())
        script_tag = f'<script src="songs-data.js?v={hashlib.sha256(js).hexdigest()[:20]}"></script><script>var V='.encode()
        link = f'<link rel="stylesheet" href="style.css?v={hashlib.sha256(css).hexdigest()[:20]}">'.encode()
        for name, original in pages.items():
            html = (self.out / f"{name}.html").read_bytes()
            self.assertEqual(html.count(script_tag), 1)
            self.assertEqual(html.count(link), 1)
            self.assertNotIn(self.data.encode(), html)
            self.assertNotIn(self.css.encode(), html)
            self.assertEqual(html.replace(script_tag, b"<script>" + js[:-2] + b",V=")
                             .replace(link, b"<style>" + css + b"</style>"), original)

    def test_page_specific_data_and_styles_are_never_overwritten(self):
        custom = self.page("custom", '[{"song":"different"}]', "p{color:red}")
        self.page("rules", "[]")
        self.page("album", prefix="window.init();")
        self.page("board", css="body{color:blue}")
        plain = b"<!doctype html><p>No styles or data</p>"
        (self.out / "plain.html").write_bytes(plain)
        split.split_data_from_html(self.out)
        self.assertEqual((self.out / "plain.html").read_bytes(), plain)
        self.assertEqual((self.out / "custom.html").read_bytes(), custom)
        self.assertIn(b"var D=[],V=", (self.out / "rules.html").read_bytes())
        self.assertIn(b"window.init();var D=", (self.out / "album.html").read_bytes())
        board = (self.out / "board.html").read_bytes()
        self.assertIn(b"<style>body{color:blue}</style>", board)
        self.assertIn(b"songs-data.js?v=", board)

    def test_data_and_style_cache_keys_change_independently(self):
        def urls():
            split.split_data_from_html(self.out)
            html = (self.out / "songs.html").read_bytes()
            return tuple(html.split(name + b"?v=")[1].split(b'"', 1)[0]
                         for name in (b"songs-data.js", b"style.css"))
        first = urls()
        self.assertEqual(first, urls())
        self.page("songs", '[{"song":"changed"}]')
        second = urls()
        self.assertNotEqual(first[0], second[0])
        self.assertEqual(first[1], second[1])
        self.page("songs", '[{"song":"changed"}]', "p{color:red}")
        third = urls()
        self.assertEqual(second[0], third[0])
        self.assertNotEqual(second[1], third[1])

    def test_invalid_or_incomplete_source_stops_publication(self):
        for broken in (b"no list", b"<script>var D=[", b"<script>var D=[],X=0;</script>",
                       b"<script>var D=[],V=0;</script>", b"<style>x</style><script>var D={},V=0;"):
            with self.subTest(broken=broken):
                (self.out / "songs.html").write_bytes(broken)
                with self.assertRaises(ValueError):
                    split.split_data_from_html(self.out)
                self.assertFalse((self.out / "songs-data.js").exists())
        (self.out / "songs.html").unlink()
        with self.assertRaises(FileNotFoundError):
            split.split_data_from_html(self.out)

    def test_repeated_run_checks_already_split_assets(self):
        split.split_data_from_html(self.out)
        self.assertFalse(split.split_data_from_html(self.out))
        (self.out / "songs-data.js").write_bytes(b"corrupt")
        with self.assertRaises(ValueError):
            split.split_data_from_html(self.out)


if __name__ == "__main__":
    unittest.main()
