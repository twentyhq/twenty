"""An exported screen (export-dom.mjs, <review>/dom/<name>.html), ready to sit in an artboard.
DOM is set by build-review.py to the review's dom/ folder."""
import base64
import pathlib

DOM = pathlib.Path('.')


def html(name):
    """The exported screen, its images inlined (a board is one file: it cannot carry <name>-assets/)."""
    s = (DOM / f'{name}.html').read_text()
    assets = DOM / f'{name}-assets'
    for f in (sorted(assets.iterdir()) if assets.exists() else []):
        if f.stat().st_size <= 600_000 and f.name in s:
            mime = {'jpg': 'image/jpeg', 'svg': 'image/svg+xml'}.get(f.suffix[1:], f'image/{f.suffix[1:]}')
            data = f'data:{mime};base64,{base64.b64encode(f.read_bytes()).decode()}'
            s = s.replace(f'"{f.name}"', f'"{data}"').replace(f'({f.name})', f'({data})').replace(f"'{f.name}'", f"'{data}'")
    return s


def screen(name, w=1440, h=900):
    return f'<div style="position: relative; width: {w}px; height: {h}px; overflow: hidden; background: #ffffff; font-family: Inter, sans-serif">{html(name)}</div>'


def frag(name, x, y, w, h, scale=1, vw=1440, vh=1000, over=''):
    """A clip of an exported screen at (x, y, w, h), scaled; `over` is drawn in the clip's scaled coordinates."""
    inner = f'<div style="position: absolute; left: {-x}px; top: {-y}px; width: {vw}px; height: {vh}px">{html(name)}</div>'
    inner = f'<div style="position: absolute; left: 0; top: 0; width: {w}px; height: {h}px; transform: scale({scale}); transform-origin: 0 0; overflow: hidden">{inner}</div>'
    return (f'<div style="position: relative; flex-shrink: 0; width: {w * scale:.0f}px; height: {h * scale:.0f}px; overflow: hidden; background: #ffffff; font-family: Inter, sans-serif; '
            f'border-radius: 8px; box-shadow: 0 0 0 1px #ebebeb, 0 4px 16px rgba(0,0,0,0.06)">{inner}{over}</div>')
