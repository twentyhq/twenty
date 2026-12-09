"""The Storybook page of a Twenty UI piece, on Twenty's public Storybook (or STORYBOOK_URL).
Its index.json is the source of truth (a story may declare its own id). Fetch it next to the review first:
  curl -s https://storybook.twenty.com/index.json -o <review>/dom/storybook-index.json
link(name) -> url or None; without that file, the boards build without links."""
import json, os, pathlib

BASE = os.environ.get('STORYBOOK_URL', 'https://storybook.twenty.com').rstrip('/')
ALIASES = {'Field.Label': 'Field', 'Field.Description': 'Field', 'Field.Error': 'Field', 'Field.Root': 'Field',
           'Select.Trigger': 'Select', 'Section.Root': 'Section', 'Section.Header': 'Section', 'OverflowingText': 'Text'}
_index = {}


def load(cache: pathlib.Path):
    if not cache.exists():
        return
    data = cache.read_bytes()
    by_title = {}
    for e in json.loads(data)['entries'].values():
        by_title.setdefault(e['title'], []).append(e)
    for title, es in by_title.items():
        last = title.rsplit('/', 1)[-1]
        if last in _index and len(_index[last][1]) <= len(title):
            continue   # the piece itself, not one of its sub-pages
        e = ([x for x in es if x['type'] == 'docs'] or es)[0]
        _index[last] = (f"{BASE}/?path=/{'docs' if e['type'] == 'docs' else 'story'}/{e['id']}", title)


def link(name):
    name = ALIASES.get(name, name).split(' ')[0]
    hit = _index.get(name) or _index.get(name.split('.')[0])
    return hit[0] if hit else None
