"""Run with python3 tests/portfolio.py. No server or packages required."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
import unittest
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]
# An old address that only forwards to its new page is not a study.
STUDIES = {f'/projects/{p.parent.name}/' for p in ROOT.glob('projects/*/index.html')
           if 'http-equiv="refresh"' not in p.read_text(encoding='utf-8')}
SITE = 'http://portfolio.test'
ORIGIN = 'https://' + (ROOT / 'CNAME').read_text().strip()


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.elements = []
        self.feed(path.read_text(encoding='utf-8'))
        self.close()

    def handle_starttag(self, tag, attrs):
        self.elements.append(dict(attrs))

    def values(self, name):
        return [attrs[name] for attrs in self.elements if attrs.get(name)]

    def meta(self, key):
        return [el.get('content') for el in self.elements if el.get('property', el.get('name')) == key]


class Portfolio(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = {}
        for url in sorted(STUDIES | {'/', '/work.html', '/pro/monolyft/', '/engineering/illuminating-margins.html'}):
            path = ROOT / url.lstrip('/')
            cls.pages[url] = Page(path / 'index.html' if path.is_dir() else path)

    def test_archive_covers_every_study_once(self):
        archive = self.pages['/work.html']
        links = [el['href'] for el in archive.elements if 'index-visual' in el.get('class', '').split()]
        self.assertCountEqual(links, STUDIES)
        categories = Counter(archive.values('data-category'))
        self.assertEqual(sum(categories.values()), len(STUDIES))
        self.assertCountEqual(archive.values('data-filter'), ['all', *categories])
        self.assertIn(f'{len(STUDIES)} projects shown', (ROOT / 'work.html').read_text())
        self.assertIn(f'View all {len(STUDIES)} projects', (ROOT / 'index.html').read_text())

    def test_sitemaps(self):
        expected = set(self.pages) | {'/dots/'}
        tree = ET.parse(ROOT / 'sitemap.xml')
        self.assertCountEqual([loc.text for loc in tree.findall('{*}url/{*}loc')],
                              [ORIGIN + url for url in expected])
        self.assertTrue(expected <= set(Page(ROOT / 'sitemap.html').values('href')))
        self.assertIn('Sitemap: ' + ORIGIN + '/sitemap.xml', (ROOT / 'robots.txt').read_text().splitlines())

    def test_static_sharing_cards(self):
        images = set()
        for url, page in {**self.pages, '/dots/': Page(ROOT / 'dots/index.html')}.items():
            with self.subTest(url=url):
                self.assertEqual([el['href'] for el in page.elements if el.get('rel') == 'canonical'], [ORIGIN + url])
                self.assertEqual(page.meta('og:url'), [ORIGIN + url])
                self.assertEqual(page.meta('twitter:card'), ['summary_large_image'])
                for field in ('title', 'description', 'image', 'image:alt'):
                    values = page.meta('og:' + field)
                    self.assertEqual(len(values), 1, field)
                    self.assertTrue(values[0], field)
                    self.assertEqual(page.meta('twitter:' + field), values)
                image, = page.meta('og:image')
                self.assertTrue(image.startswith(ORIGIN + '/'))
                self.assertNotIn(image, images)
                images.add(image)
                asset = ROOT / urlsplit(image).path.lstrip('/')
                self.assertTrue(asset.is_file(), asset)
                self.assertEqual(page.meta('og:image:type'), [{'.jpg':'image/jpeg', '.png':'image/png'}[asset.suffix]])
                self.assertEqual(page.meta('og:image:width'), ['1200'])
                self.assertEqual(page.meta('og:image:height'), ['630'])

    def test_page_references(self):
        for url, page in self.pages.items():
            with self.subTest(url=url):
                for field in ('id', 'data-shot'):
                    values = page.values(field)
                    self.assertEqual(len(values), len(set(values)), field)
                for ref in page.values('aria-controls'):
                    self.assertTrue(set(ref.split()).issubset(page.values('id')), ref)
                sources = [entry.strip().split()[0] for srcset in page.values('srcset')
                           for entry in srcset.split(',') if entry.strip()]
                for ref in sources + page.values('src') + page.values('href') + page.values('data-lightbox'):
                    target = urlsplit(urljoin(SITE + url, ref))
                    if target.netloc != 'portfolio.test':
                        continue
                    path = ROOT / unquote(target.path).lstrip('/')
                    if path.is_dir():
                        path /= 'index.html'
                    self.assertTrue(path.is_file(), ref)
                    if target.fragment and target.path in self.pages:
                        self.assertIn(unquote(target.fragment), self.pages[target.path].values('id'), ref)


if __name__ == '__main__':
    unittest.main()
