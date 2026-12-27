"""Keep LINE announcement artwork paired, even when only one look is sent to the group."""
from pathlib import Path
import struct
import unittest


ROOT = Path(__file__).resolve().parents[1] / 'static' / 'cards'


class NoticeArtworkTests(unittest.TestCase):
    def test_announcement_art_has_two_distinct_matching_banners(self):
        garden, forest = [
            {p.name: p for p in (ROOT / look).glob('issue-*.png')}
            for look in ('garden', 'forest')
        ]
        self.assertSetEqual(set(garden), set(forest))
        self.assertTrue({'issue-judge-preview.png', 'issue-judges.png'} <= set(garden))
        for name in garden:
            with self.subTest(name=name):
                versions = [group[name].read_bytes() for group in (garden, forest)]
                self.assertNotEqual(*versions)
                for image in versions:
                    self.assertEqual(image[:8], b'\x89PNG\r\n\x1a\n')
                    width, height = struct.unpack('>II', image[16:24])
                    self.assertGreaterEqual(width, 900)
                    self.assertEqual(width, height * 3)
        for group in garden, forest:
            self.assertNotEqual(group['issue-judge-preview.png'].read_bytes(),
                                group['issue-judges.png'].read_bytes())
