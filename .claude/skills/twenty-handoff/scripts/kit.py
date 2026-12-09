"""Shared building blocks for the handoff artboards: frames, marks, notes, sections, the artboard page.
Every page builder imports it: `import kit as bb` (the name the builders were written with)."""

OR, MAG, RED, BLUE, MUTE = '#b45309', '#c026a3', '#c8372d', '#1961ed', '#6b6b6b'
MONO = "font-family: ui-monospace, Menlo, monospace; font-size: 12px; line-height: 1.5"


def img_frag(src, iw, ih, x, y, w, h, scale=1, over=''):
    return (f'<div style="position: relative; flex-shrink: 0; width: {w * scale}px; height: {h * scale}px; overflow: hidden; background: #ffffff; border-radius: 8px; box-shadow: 0 0 0 1px #ebebeb, 0 4px 16px rgba(0,0,0,0.06)">'
            f'<img src="{src}" alt="" style="position: absolute; left: {-x * scale}px; top: {-y * scale}px; width: {iw * scale}px; height: {ih * scale}px; max-width: none">{over}</div>')


def box(x, y, w, h, css):
    return f'<div style="position: absolute; left: {x}px; top: {y}px; width: {w}px; height: {h}px; box-sizing: border-box; pointer-events: none; {css}"></div>'


def label(t, color=MUTE):
    return f'<div style="{MONO}; color: {color}">{t}</div>'


def note(t, color=MUTE, w=None, n=None):
    pin = (f'<span style="display: inline-block; width: 16px; height: 16px; border-radius: 8px; background: {color if color in (RED, '#c2410c') else BLUE}; color: #fff; font: 600 10px/16px Inter, sans-serif; '
           f'text-align: center; margin-right: 6px; vertical-align: 1px">{n}</span>') if n else ''
    return f'<div style="{MONO}; color: {color}{"; width: %dpx" % w if w else ""}">{pin}{t}</div>'


def mark(x, y, w, h, n, color=BLUE, dashed=False):
    """The one way to point at something: 2 px outline + numbered pin. Dashed only for something absent."""
    return (box(x, y, w, h, f'border: 2px {"dashed" if dashed else "solid"} {color}; border-radius: 5px') +
            f'<div style="position: absolute; left: {x - 9}px; top: {y - 9}px; width: 18px; height: 18px; border-radius: 9px; background: {color}; color: #fff; '
            f'font: 600 10px/18px Inter, sans-serif; text-align: center; box-shadow: 0 0 0 2px #fff">{n}</div>')


def dim(x1, x2, text, y=0, color=MAG):
    """Horizontal dimension line, ticks at both ends, label above on two lines (name, then value)."""
    w = x2 - x1
    if w < 6:          # nothing to measure: no label, so two never sit on top of each other
        return ''
    name, _, value = text.partition(' · ')
    return (f'<div style="position: absolute; left: {x1}px; top: {y}px; width: {w}px; height: 48px">'
            f'<div style="{MONO}; font-size: 11px; line-height: 15px; color: {color}; text-align: center; white-space: nowrap">{name}<br>{value}</div>'
            f'<div style="position: absolute; left: 0; right: 0; top: 38px; height: 1px; background: {color}"></div>'
            f'<div style="position: absolute; left: 0; top: 33px; width: 1px; height: 11px; background: {color}"></div>'
            f'<div style="position: absolute; right: 0; top: 33px; width: 1px; height: 11px; background: {color}"></div></div>')


def arrow(length=96, color=MUTE, text=''):
    return (f'<div style="display: flex; flex-direction: column; align-items: center; gap: 6px; flex-shrink: 0; width: {length}px; margin: 96px 16px 0; text-align: center">'
            f'<svg width="{length}" height="12" viewBox="0 0 {length} 12" aria-hidden="true"><line x1="0" y1="6" x2="{length - 2}" y2="6" stroke="{color}" stroke-width="1.5"/>'
            f'<polyline points="{length - 9},1 {length - 2},6 {length - 9},11" fill="none" stroke="{color}" stroke-width="1.5"/></svg>'
            f'{note(text, color) if text else ""}</div>')


def bullets(items):
    lis = ''.join(f'<li style="margin: 0 0 6px">{i}</li>' for i in items)
    return f'<ul style="margin: 0; padding-left: 20px; font-size: 15px; line-height: 1.55; color: #444444">{lis}</ul>'


def section(title, items, panel):
    return (f'<section style="display: flex; flex-direction: column; gap: 14px">'
            f'<h2 style="margin: 0; font-size: 24px; line-height: 1.25; font-weight: 600; letter-spacing: -0.01em; color: #222222">{title}</h2>'
            f'{bullets(items)}'
            + (f'<div style="margin-top: 14px; background: #f4f4f6; border-radius: 16px; padding: 48px 56px; display: flex; flex-direction: column; align-items: center; gap: 28px">{panel}</div>' if panel else '') +
            f''
            f'</section>')


def col(*children, gap=10, align='flex-start'):
    return f'<div style="display: flex; flex-direction: column; gap: {gap}px; align-items: {align}">{"".join(children)}</div>'


def row(*children, gap=0, align='center'):
    return f'<div style="display: flex; align-items: {align}; gap: {gap}px">{"".join(children)}</div>'


def doc(title, h1, body, w=1000, h=2000):
    return f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;display=swap" rel="stylesheet">
<style>
body{{margin:0}}
code{{font-family:ui-monospace,Menlo,monospace;font-size:13px;background:#f1f1f1;padding:1px 5px;border-radius:4px}}
</style>
</helmet>
<div data-root style="width: {w}px; height: {h}px; box-sizing: border-box; padding: 72px 72px 64px; background: #ffffff; font-family: Inter, system-ui, sans-serif; color: #333333; display: flex; flex-direction: column; gap: 64px; overflow: hidden">
{'<h1 style="margin: 0; font-size: 48px; line-height: 1.1; font-weight: 700; letter-spacing: -0.02em; color: #1a1a1a">%s</h1>' % h1 if h1 else ''}
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
