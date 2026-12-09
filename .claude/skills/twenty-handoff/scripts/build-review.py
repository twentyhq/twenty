"""twenty-handoff · the three boards of one app screen: Layout, Components and tokens, States.

Usage: python3 build-review.py <project-dir> <review-dir>/review.json
<project-dir> is the canvas's project/ folder on disk; canvas.json is created there if missing.

Input, all in <review-dir>/:
  dom/<screen>.html + dom/<screen>-blocks.json   export-dom.mjs with BLOCKS=1 (the screen at rest, its column and blocks)
  dom/<state>.html                               one export per state, made with STEPS='…'
  review.json                                    what the code says (see SKILL.md, step 3)
Measures come from the DOM, never typed by hand; the pieces of each block come from the code (review.json).
Writes <prefix>Layout, <prefix>Components, <prefix>States into the project, and their place in canvas.json.
Board texts are in English; HANDOFF_STRINGS=<file.json> maps each English text to another language."""
import json, os, pathlib, re, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import kit as bb
import domscreen
import storybook

P, CFG = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
_STR = json.loads(pathlib.Path(os.environ['HANDOFF_STRINGS']).read_text()) if os.environ.get('HANDOFF_STRINGS') else {}


def t(s, **kw):
    """A board text: English as written here, or its translation from HANDOFF_STRINGS.
    On a screen of the product itself, what an app review calls "the app" is twenty-front."""
    s = _STR.get(s, s)
    if FRONT_MODE:
        for a, b in (('The app’s', 'twenty-front’s'), ('the app’s', 'twenty-front’s'), ('the app', 'twenty-front'), ('The app', 'twenty-front'), ('l’app', 'twenty-front'), ('L’app', 'twenty-front')):
            s = s.replace(a, b)
    return s.format(**kw) if kw else s


R = json.loads(CFG.read_text())
FRONT_MODE = R.get('source') == 'twenty-front'   # the screen is Twenty's own (Settings, a table…), not an app's page
APPN = 'twenty-front' if FRONT_MODE else 'App'
HERE = CFG.parent
domscreen.DOM = HERE / 'dom'
storybook.load(HERE / 'dom' / 'storybook-index.json')
PRE = R['prefix']
VW, VH = R.get('viewport', [1440, 900])
B = json.loads((HERE / 'dom' / f"{R['screen']}-blocks.json").read_text())
COLX, COLY, COLW, COLH = B['column']['box']
AX, AY, AW, AH = B['column']['area']

VIOLET, TEAL, GREY, PINK, ORANGE = '#9747ff', '#1e40af', '#8a8a8a', '#db2777', '#e8890c'   # TEAL is twenty-front's colour (navy): the same on every screen
KIND = {'ui_c': (VIOLET, '◆', 'Twenty UI · composant'), 'ui_p': (VIOLET, '◇', 'Twenty UI · primitive'),
        'front': (TEAL, '◆', 'twenty-front'), 'app': (GREY, '■', 'custom, in the app')}
VERDICT = {'ok': ('#1a8f4c', t('✓ Right')), 'warn': ('#c77700', t('! To discuss')), 'bad': (bb.RED, t('✕ To fix'))}
BOARDS = [('Layout', t('1 · Layout')), ('Components', t('2 · Components and tokens')), ('States', t('3 · States'))]   # canvas order and titles


def nav(cur):
    items = ''.join(
        f'<a href="#artboard-{PRE}{b}" style="text-decoration: none; white-space: nowrap; padding: 3px 8px; border-radius: 6px; '
        + (f'color: {bb.BLUE}; background: #eef3fe; font-weight: 600' if b == cur else f'color: {GREY}') + f'">{t}</a>' for b, t in BOARDS)
    return (f'<div style="margin: -44px 0 -36px"><nav data-handoff-nav style="display: flex; align-items: center; gap: 2px; font: 500 12px/18px Inter, system-ui, sans-serif">'
            f'<span style="font-family: ui-monospace, Menlo, monospace; color: {GREY}; margin-right: 8px">{R["tag"]}</span>{items}</nav></div>')


def board(key, h1, body, h, w=1400):
    return bb.doc(h1, h1, body, w=w, h=h)


def pin(n, color):
    return (f'<span style="display: inline-block; width: 20px; height: 20px; border-radius: 10px; background: {color}; color: #fff; '
            f'font: 600 11px/20px Inter, sans-serif; text-align: center; flex-shrink: 0">{n}</span>')



def css(raw):
    """A CSS declaration as the boards show code: property in grey, a spacing token as a blue chip, a hard value in red."""
    if not raw:
        return f'<span style="font: 12px ui-monospace, Menlo, monospace; color: {GREY}">{t("computed by the browser")}</span>'
    prop, _, val = raw.partition(':')
    val = re.sub(r'(?<![\w-])(\d+(?:\.\d+)?px)', '\x01\\1\x02', val)
    val = re.sub(r'var\(--t-spacing-([0-9_]+)\)', lambda m: '\x03spacing-' + m.group(1).replace('_', '.') + '\x04', val)
    val = re.sub(r'var\((--[a-z0-9-]+)[^)]*\)?', lambda m: '\x05' + m.group(1) + '\x06', val)
    val = (val.replace('\x01', '<span style="color: #c8372d; font-weight: 600">').replace('\x02', '</span>')
              .replace('\x03', '<span style="background: #e8f1fe; color: #1961ed; border-radius: 3px; padding: 0 4px">').replace('\x04', '</span>')
              .replace('\x05', f'<span style="color: {VIOLET}">').replace('\x06', '</span>'))
    return (f'<code style="display: inline-block; font: 12px/20px ui-monospace, Menlo, monospace; background: #f6f6f8; border: 1px solid #ebebef; border-radius: 5px; '
            f'padding: 1px 7px; color: #222222; white-space: nowrap"><span style="color: #8a8a8a">{prop}:</span>{val}</code>')



def sb(name, small=False):
    """A link to the piece's Storybook page, when it has one."""
    url = storybook.link(name)
    if not url:
        return ''
    return (f'<a href="{url}" style="display: inline-flex; align-items: center; gap: 3px; margin-left: 6px; padding: 0 5px; border-radius: 4px; background: #eef3fe; color: #1961ed; '
            f'font: 600 {10 if small else 11}px/16px Inter, sans-serif; text-decoration: none; white-space: nowrap; vertical-align: 1px">Storybook ↗</a>')


def tag(t, color):
    return f'<span style="color: {color}; font-weight: 600">{t}</span>'


PAD = 32
AV, AVP = 1600 - 144, 1600 - 144 - 112   # width for a view: in a section, in a section's grey panel


def fit(want, width, room):
    """The scale for a view: the wanted one, unless the view would not fit in its room."""
    return round(min(want, room / width), 3)
CROP = [COLX - PAD, COLY - PAD, COLW + 2 * PAD, COLH + 2 * PAD]   # the column, with a margin: what every close-up shows


def shot(name, crop=None, scale=1, over=''):
    x, y, w, h = crop or CROP
    return domscreen.frag(name, x, y, w, h, scale, VW, VH, over)


# ---------- 3 · States: the screen at rest, then for each state a close-up of every change ----------
KINDS = [('rest', t('At rest')), ('focus', t('Focus')), ('error', t('Error')), ('success', t('Success')), ('loading', t('Loading')),
         ('empty', t('Empty')), ('disabled', t('Disabled')), ('open', t('Menu open'))]
H2S = 'margin: 0; font-size: 24px; line-height: 1.25; font-weight: 600; letter-spacing: -0.01em; color: #222222'
rest, others = R['states'][0], R['states'][1:]
DIFF = json.loads(subprocess.run(['node', str(pathlib.Path(__file__).parent / 'diff-states.mjs'), str(HERE / 'dom'), str(VW), str(VH), rest['dom']] + [st['dom'] for st in others],
                                 capture_output=True, text=True, check=True).stdout) if others else {}
_MODS, _APPC, _VIO = R.get('modules', {}), (TEAL if FRONT_MODE else '#0f8a7e'), '#9747ff'


def change_author(st, box):
    """Who draws what changed: the smallest Twenty UI piece around it in the state's own record, else the app."""
    f = HERE / 'dom' / f"{st['dom']}-parts.json"
    cx, cy = box[0] + min(box[2], 40) / 2, box[1] + box[3] / 2
    best, in_portal = None, False
    for e in (json.loads(f.read_text()) if f.exists() else []):
        x, y, w, h = e['box']
        in_portal = in_portal or bool(e.get('portal') and x - 2 <= cx <= x + w + 2 and y - 2 <= cy <= y + h + 2)
        if e['kind'] != 'ui' or not (x - 2 <= cx <= x + w + 2 and y - 2 <= cy <= y + h + 2):
            continue
        # a piece in a portal (an open menu) sits over the page: it wins, and its outermost piece names it
        rank = (1, w * h) if e.get('portal') else (0, -w * h)
        if best is None or rank > best[0]:
            best = (rank, e)
    best = best[1] if best else None
    if in_portal and not (best and best.get('portal')):
        return '#5b6170', t('Menu · drawn over the page')   # a portal whose pieces carry no module class: its author is not readable here
    return (_VIO, 'Twenty UI · ' + _MODS.get(best['mod'], best['part'])) if best else (_APPC, APPN)


def verdict_pill(st):
    if st.get('verdict') not in VERDICT:
        return ''
    c, name = VERDICT[st['verdict']]
    return f'<span style="background: {c}; color: #fff; font: 600 11px/14px Inter, sans-serif; padding: 2px 6px; border-radius: 4px; white-space: nowrap">{name}</span>'


def state_head(st):
    return (f'<div style="display: flex; align-items: center; gap: 10px"><h2 style="{H2S}">{st["title"]}</h2>{verdict_pill(st)}</div>'
            f'{bb.label(st.get("how", ""))}')


n_changes = 0
cards = (f'<div style="grid-column: 1 / -1; display: flex; flex-direction: column; gap: 12px; min-width: 0">{state_head(rest)}'
         f'<div style="background: #f4f4f6; border-radius: 16px; padding: 32px; display: flex; justify-content: center">{shot(rest["dom"], None, fit(1.0, CROP[2], 1560 - 144 - 64))}</div>'
         f'{bb.bullets(rest["notes"])}</div>')
for st in others:
    views = ''
    for g in DIFF.get(st['dom'], [])[:4]:
        n_changes += 1
        x, y, w, h = g['box']
        cw = min(max(w + 48, 360), 640)          # never a keyhole: at least 360 px around a small change
        crop = [max(min(x - (cw - min(w, cw - 48)) / 2, VW - cw), 0), max(y - 56, 0), cw, min(h + 104, 420)]
        crop[2], crop[3] = min(crop[2], VW - crop[0]), min(crop[3], VH - crop[1])
        sc = fit(1.3, crop[2], 600)
        c, who_ = change_author(st, g['box'])
        fx, fy = (x - crop[0]) * sc, (y - crop[1]) * sc
        fw, fh = min(w * sc, crop[2] * sc - fx - 4), min(h * sc, crop[3] * sc - fy - 4)
        over = (f'<div style="position: absolute; left: {fx - 4:.0f}px; top: {fy - 4:.0f}px; width: {fw + 8:.0f}px; height: {fh + 8:.0f}px; border: 2px solid {c}; border-radius: 5px; box-sizing: border-box"></div>'
                f'<div style="position: absolute; left: {fx - 4:.0f}px; top: {fy - 8:.0f}px; transform: translateY(-100%); background: {c}; color: #fff; font: 600 11px/14px Inter, sans-serif; padding: 2px 6px; border-radius: 4px; white-space: nowrap">{who_}</div>')
        views += shot(st['dom'], crop, sc, over)
    if not views:
        views = f'<div style="font-size: 13px; color: #8a8a8a">{t("No visible change from the screen at rest.")}</div>'
    gone = DIFF.get(st['dom'] + ':gone', [])
    if gone:
        views += (f'<div style="align-self: stretch; font-size: 13px; line-height: 1.6; color: #444444"><b>{t("No longer on screen")}</b> : '
                  + ' · '.join(f'<span style="text-decoration: line-through; color: #8a8a8a">{g_}</span>' for g_ in gone) + '</div>')
    cards += (f'<div style="display: flex; flex-direction: column; gap: 12px; min-width: 0">{state_head(st)}'
              f'<div style="background: #f4f4f6; border-radius: 16px; padding: 32px; display: flex; flex-direction: column; align-items: center; gap: 20px">{views}</div>'
              f'{bb.bullets(st["notes"])}</div>')
shown_kinds = {st.get('kind') for st in R['states']}
chips = ''.join(f'<span style="display: inline-flex; align-items: center; gap: 5px; height: 24px; padding: 0 10px; border-radius: 12px; font: 500 12px Inter, sans-serif; '
                f'{"background: #e6f4ec; color: #1a8f4c" if k in shown_kinds else "background: #f1f1f3; color: #8a8a8a"}">{"✓" if k in shown_kinds else "–"} {name}</span>' for k, name in KINDS)
judged = [st for st in R['states'] if st.get('verdict') in VERDICT]
n_right = sum(1 for st in judged if st['verdict'] == 'ok')
def stcard(value, label, how, color):
    return (f'<div style="flex: 1; min-width: 220px; background: #f7f7f9; border-radius: 12px; padding: 18px 20px; display: flex; flex-direction: column; gap: 6px">'
            f'<div style="font: 700 34px/1 Inter, sans-serif; color: {color}">{value}</div><div style="font-size: 15px; font-weight: 600; color: #222222">{label}</div>'
            f'<div style="font-size: 12px; line-height: 1.5; color: #666666">{how}</div></div>')
n_shown = len(shown_kinds & {k for k, _ in KINDS})
summary = (f'<section style="display: flex; flex-direction: column; gap: 14px"><h2 style="{H2S}">{t("Summary")}</h2><div style="display: flex; gap: 16px; flex-wrap: wrap">'
           + stcard(f'{n_shown} / {len(KINDS)}', t('States shown'), t('of the states a screen can have; the others were not exported'), '#1a8f4c' if n_shown == len(KINDS) else '#c77700')
           + stcard(f'{round(100 * n_right / len(judged))} %' if judged else '—', t('States right'), t('{a} of {b}, by the review’s verdict', a=n_right, b=len(judged)), '#1a8f4c' if judged and n_right == len(judged) else '#c77700')
           + stcard(str(n_changes), t('Changes found'), t('regions that differ from the screen at rest, read in the DOM'), '#222222')
           + f'</div><div style="display: flex; gap: 8px; flex-wrap: wrap">{chips}</div>'
           + f'<div style="display: flex; gap: 20px; flex-wrap: wrap; font-size: 13px; color: #444444">'
           + ''.join(f'<span style="display: inline-flex; gap: 6px; align-items: center"><span style="background: {c}; color: #fff; font: 600 11px/18px ui-monospace, Menlo, monospace; padding: 0 6px; border-radius: 3px">{n}</span>{d}</span>'
                     for c, n, d in [(_APPC, APPN, t('the change is drawn by the app')), (_VIO, 'Twenty UI', t('the change is drawn by a Twenty UI piece'))])
           + f'</div><div style="font-size: 13px; color: #8a8a8a">{t("First pass: only the exported states are shown, and a menu opened over the page has no readable author.")}</div></section>')
body = summary + f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 56px 48px; align-items: start">{cards}</div>'
files = {f'{PRE}States': (board('States', t('States'), body, 2000, w=1560), 2000)}

# ---------- 6 · Largeurs et blocs: the page, its column and grid, then every margin, padding and gap with who sets it ----------
SP = [e for e in json.loads((HERE / 'dom' / f"{R['screen']}-spacing.json").read_text()) if e['box'][2] >= 4 and e['box'][3] >= 4]
MODS = R.get('modules', {})          # CSS-module hash -> Twenty UI piece, read in the code
APP = R.get('app_parts', {})         # "tag:text" -> what the app calls that element
APPC = TEAL if FRONT_MODE else '#0f8a7e'                     # set by the app (custom): teal, so orange and red stay for verdicts
RGB = lambda h: ', '.join(str(int(h[k:k + 2], 16)) for k in (1, 3, 5))
left, right = COLX - AX, AX + AW - (COLX + COLW)


def who(e, p):
    """(color, label) of whoever sets this value."""
    if p['src'] == 'app':
        return APPC, APPN + ' · ' + APP.get(f"{e['tag']}:{e['text']}", f"{e['tag']} “{e['text'][:18]}”")
    mod = p.get('module') or e.get('mod')   # the rule's module, else the element's own
    if p['src'] == 'module' or mod:
        return VIOLET, 'Twenty UI · ' + MODS.get(mod, p.get('part') or t('piece'))
    if e['box'][2] >= AW - 2:
        return GREY, 'Twenty · page'
    return GREY, t('browser')


def how(p):
    m = re.search(r'var\(--t-spacing-([0-9_]+)\)', p['raw'])
    if m:
        return f'token <code>spacing-{m.group(1).replace("_", ".")}</code>', bb.BLUE
    if 'var(--tw-' in p['raw']:
        return 'variable du composant', VIOLET
    if re.search(r'\d+px', p['raw']):
        return tag('en dur', bb.RED), bb.RED
    return '—', GREY


# 1. the page, as it is
S1 = fit(0.86, VW, AVP)
s1 = bb.section(t('The page'), [t('The screen as Twenty shows it, at {w} × {h}. Sidebar and header: Twenty. The rest: the app.', w=VW, h=VH)],
                shot(R['screen'], [0, 0, VW, VH], S1))

_ALL = [e for e in json.loads((HERE / 'dom' / f"{R['screen']}-parts.json").read_text()) if e['box'][2] >= 4 and e['box'][3] >= 4 and not e.get('portal')]
PARTS = [e for e in _ALL if e['kind'] != 'restyle']
# Twenty UI pieces the app restyles with an inline style (a fake Twenty UI). The DOM only says a piece has an inline style;
# it counts as the app's when the app's code sets that property in a style={{…}} — a piece may style its own children.
_CODE = '\n'.join((HERE / f).read_text() for f in R.get('code', []))
def _camel(prop):
    return re.sub(r'-([a-z])', lambda m: m.group(1).upper(), prop.strip())
RESTYLED = [e for e in _ALL if e['kind'] == 'restyle'
            and any(re.search(r'style=\{\{[^}]*\b' + _camel(d.split(':')[0]) + r'\s*:', _CODE) for d in e['restyled'].split(';') if ':' in d)]
CONTAINERS = set(R.get('containers', []))   # modules of Twenty UI components the app fills with its own pieces (a Section)
COL_E = next((e for e in SP if e.get('isColumn')), None)
# the app's page: its <main> if it has one, else the app's outermost element, which is then its column too
MAIN = next((e for e in SP if e['tag'] == 'main'), None) or next((e for e in SP if e['box'] == [AX, AY, AW, AH] and not e.get('isColumn')), None) or COL_E
COL_IS_PAGE = MAIN is COL_E
GREEN, BLUEC = 'rgba(147, 196, 125, 0.6)', 'rgba(111, 168, 220, 0.16)'   # padding and content, as an inspector paints them


def vdim(x, y1, y2, text, color=PINK, side='left'):
    """Vertical dimension line at x, from y1 to y2, label on its left (or right)."""
    h = y2 - y1
    return (f'<div style="position: absolute; left: {x - 6}px; top: {y1}px; width: 12px; height: {h}px">'
            f'<div style="position: absolute; left: 6px; top: 0; bottom: 0; width: 1px; background: {color}"></div>'
            f'<div style="position: absolute; left: 0; top: 0; width: 12px; height: 1px; background: {color}"></div>'
            f'<div style="position: absolute; left: 0; bottom: 0; width: 12px; height: 1px; background: {color}"></div>'
            f'<div style="position: absolute; {"right" if side == "left" else "left"}: 18px; top: {h / 2 - 8}px; font: 11px/16px ui-monospace, Menlo, monospace; color: {color}; white-space: nowrap">{text}</div></div>')


def boxmodel(e, title, src):
    """An element as an inspector draws it: margin, border, padding, content."""
    bm = e['boxModel']
    def ring(name, vals, bg, inner):
        t, r, b, l = (f'{v:g}' for v in vals)
        return (f'<div style="position: relative; background: {bg}; border: 1px dashed rgba(0,0,0,0.35); padding: 26px 34px; font: 12px/16px ui-monospace, Menlo, monospace; color: #222222">'
                f'<span style="position: absolute; left: 8px; top: 5px; color: #444444">{name}</span>'
                f'<span style="position: absolute; left: 50%; top: 5px; transform: translateX(-50%)">{t}</span>'
                f'<span style="position: absolute; left: 50%; bottom: 5px; transform: translateX(-50%)">{b}</span>'
                f'<span style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%)">{l}</span>'
                f'<span style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%)">{r}</span>{inner}</div>')
    cw, ch = bm['content']
    content = f'<div style="background: #9cc3d5; border: 1px solid #555555; padding: 6px 14px; font: 12px ui-monospace, Menlo, monospace; text-align: center">{cw} × {ch}</div>'
    model = ring('margin', bm['margin'], '#d9b38c', ring('border', bm['border'], '#f3dd9b', ring('padding', bm['padding'], '#c3d08b', content)))
    return bb.col(f'<div style="font-size: 14px; font-weight: 600; color: #222222">{title}</div>', f'<div style="width: 340px">{model}</div>', src, gap=8)


def appsrc(e):
    return ''.join(f'<div>{css(p["raw"])}</div>' for p in {p['raw']: p for p in e['props'] if p['src'] == 'app'}.values())


# 2. where the content is: Twenty's page, the app's padding, the content box, the column in it
S = fit(0.9, VW, AVP)
pad = MAIN['boxModel']['padding'] if MAIN else [0, 0, 0, 0]
cx0, cy0, cx1, cy1 = AX + pad[3], AY + pad[0], AX + AW - pad[1], AY + AH - pad[2]
lfree, rfree = COLX - cx0, cx1 - (COLX + COLW)
over = (bb.box(AX * S, 0, AW * S, AY * S, 'background: rgba(138, 138, 138, 0.16)') +
        bb.box(AX * S, AY * S, AW * S, pad[0] * S, f'background: {GREEN}') + bb.box(AX * S, cy1 * S, AW * S, pad[2] * S, f'background: {GREEN}') +
        bb.box(AX * S, cy0 * S, pad[3] * S, (cy1 - cy0) * S, f'background: {GREEN}') + bb.box(cx1 * S, cy0 * S, pad[1] * S, (cy1 - cy0) * S, f'background: {GREEN}') +
        bb.box(cx0 * S, cy0 * S, (cx1 - cx0) * S, (cy1 - cy0) * S, f'background: {BLUEC}; border: 1px dashed rgba(60, 110, 160, 0.7)') +
        bb.box(COLX * S - 3, COLY * S - 3, COLW * S + 6, COLH * S + 6, f'border: 2px solid {PINK}; border-radius: 4px'))
yd = (COLY + COLH) * S + 14
over += (bb.dim(AX * S, cx0 * S, f'padding · {pad[3]:g}', y=yd, color='#4d7a2e') +
         bb.dim(cx0 * S, COLX * S, t('centring · {v} px', v=lfree), y=yd) +
         bb.dim(COLX * S, (COLX + COLW) * S, t('column · {v} px', v=COLW), y=yd) +
         bb.dim((COLX + COLW) * S, cx1 * S, t('centring · {v} px', v=rfree), y=yd) +
         bb.dim(cx1 * S, (AX + AW) * S, f'padding · {pad[1]:g}', y=yd, color='#4d7a2e') +
         vdim((COLX + COLW) * S + 20, 0, AY * S, t('Twenty header · {v} px', v=AY), GREY, 'right') +
         vdim((COLX + COLW) * S + 20, AY * S, COLY * S, f'padding · {pad[0]:g} px', '#4d7a2e', 'right'))
legend2 = ''.join(f'<span style="display: inline-flex; gap: 6px; align-items: center"><span style="width: 14px; height: 14px; background: {c}; border: 1px solid rgba(0,0,0,0.15)"></span>{t}</span>'
                  for c, t in [('rgba(138, 138, 138, 0.3)', t('Twenty (header)')), (GREEN, t('padding of the app’s page')), (BLUEC, t('content of the page')), ('#ffffff', t('column (pink frame)'))])
host_pad = any(sum(e['boxModel'][k]) for e in SP if e.get('boxModel') and e['box'][2] >= AW - 2 and e is not MAIN for k in ('margin', 'border', 'padding'))
facts = [t('The app’s page fills Twenty’s area ({w} × {h}).', w=AW, h=AH) + ('' if host_pad else ' ' + t('Twenty adds no margin or padding there.'))]
jc = next((p for p in MAIN['props'] if p['prop'] == 'justify-content' and p['src'] == 'app'), None) if MAIN else None
padtxt = t('padding of {v} px', v=f'{pad[0]:g}') if len(set(pad)) == 1 else f'padding {" · ".join(f"{v:g}" for v in pad)} px'
if COL_IS_PAGE:
    facts.append(t('{who}: {pad}, and no column: the content fills the whole width ({v} px).', who=tag(APPN + " · page", APPC), pad=padtxt, v=f'{COLW - pad[1] - pad[3]:g}'))
elif jc and abs(lfree - rfree) <= 2:
    facts.append(t('{who}: {pad}, then {decl}: the column is centred, hence {l} and {r} px of empty space.', who=tag(APPN + " · page", APPC), pad=padtxt, decl=css(jc["raw"]), l=lfree, r=rfree))
else:
    facts.append(t('{who}: {pad}; the column sits {l} px from the left edge of the content.', who=tag(APPN + " · page", APPC), pad=padtxt, l=lfree))
col_e = COL_E
if col_e and not COL_IS_PAGE:
    mw = next((p for p in col_e['props'] if p['prop'] == 'max-width'), None)
    if mw:
        facts.append(f'{tag(APPN + " · " + t("column"), APPC)}: {css(mw["raw"])}')
facts += R.get('layout_notes', [])
models = ''.join(boxmodel(e, (t('The app’s page (no column)') if COL_IS_PAGE else t('Column')) if e['isColumn'] else t('The app’s page'), bb.col(f'<div style="font-size: 13px; color: {APPC}">App</div>', appsrc(e), gap=2))
                 for e in SP if e.get('boxModel') and (e['isColumn'] or e is MAIN))
s2 = bb.section(t('Margin, padding, content'), facts, bb.col(f'<div style="display: flex; flex-wrap: wrap; gap: 8px 20px; font-size: 13px; color: #444444">{legend2}</div>',
                shot(R['screen'], [0, 0, VW, VH], S, over), f'<div style="display: flex; gap: 48px; align-items: flex-start; margin-top: 16px">{models}</div>', gap=16, align='center'))


LEVELS = {1: ('Token', bb.BLUE), 2: (t('Primitive'), VIOLET), 3: (t('Component'), '#6d28d9'), 4: (t('Assembly'), APPC), 5: ('Page', '#2b2f38')}
MLEV = R.get('module_levels', {})     # CSS-module hash -> 3 when the piece is a component (import path twenty-ui/components/*); else 2


def glyph(level, color='#ffffff', size=12):
    """One icon per level, in Figma's manner: 5 page, 4 assemblage, 3 component (four diamonds), 2 primitive (one diamond), 1 token (hexagon)."""
    c, z = color, size
    paths = {
        5: f'<rect x="2" y="1.5" width="8" height="9" rx="1" fill="none" stroke="{c}" stroke-width="1.2"/><line x1="2" y1="4" x2="10" y2="4" stroke="{c}" stroke-width="1.2"/>',
        4: f'<rect x="1.5" y="1.5" width="9" height="9" rx="1.5" fill="none" stroke="{c}" stroke-width="1.2" stroke-dasharray="2 1.4"/><rect x="3.5" y="3.5" width="5" height="2" rx=".5" fill="{c}"/><rect x="3.5" y="6.5" width="5" height="2" rx=".5" fill="{c}"/>',
        3: ''.join(f'<rect x="{x - 1.6}" y="{y - 1.6}" width="3.2" height="3.2" transform="rotate(45 {x} {y})" fill="{c}"/>' for x, y in [(6, 2.4), (9.6, 6), (6, 9.6), (2.4, 6)]),
        2: f'<rect x="2.6" y="2.6" width="6.8" height="6.8" transform="rotate(45 6 6)" fill="none" stroke="{c}" stroke-width="1.3"/>',
        1: f'<polygon points="6,1.3 10.2,3.7 10.2,8.3 6,10.7 1.8,8.3 1.8,3.7" fill="none" stroke="{c}" stroke-width="1.3"/>',
    }
    return f'<svg width="{z}" height="{z}" viewBox="0 0 12 12" aria-hidden="true" style="flex-shrink: 0; vertical-align: -1px">{paths[level]}</svg>'


def piece(X, Y, W, H, name, level, right=True, show_level=False):
    """A frame around a piece and its tag above it, in the #32451 style: solid for Twenty UI, dashed for what the app draws."""
    c = LEVELS[level][1]
    dashed = level in (4, 5)
    frame = bb.box(X, Y, W, H, f'border: 2px {"dashed" if dashed else "solid"} {c}; border-radius: 6px; background: {"transparent" if dashed else "rgba(151, 71, 255, 0.05)"}')
    pos = f'left: {X + W}px; transform: translate(-100%, -100%)' if right else f'left: {X - 6}px; transform: translateX(-100%)'
    lab = (f'<div style="position: absolute; {pos}; top: {Y + 2 if right else Y}px; display: inline-flex; align-items: center; gap: 5px; background: {c}; color: #ffffff; '
           f'font: 600 11px/14px Inter, sans-serif; padding: 3px 7px; border-radius: 6px; white-space: nowrap">{glyph(level)}{name}'
           f'{f"<span style=\"opacity: 0.75\">· {level}</span>" if show_level else ""}</div>')
    return frame + lab


def part_name(e):
    if e['kind'] == 'ui':
        return MODS.get(e['mod'], e['part']), MLEV.get(e['mod'], 2)
    if e.get('isColumn'):
        return t('column'), 5
    return APP.get(f"div:{e['text']}", t('container')), 4

# 3. inside the content: which boxes are Twenty UI pieces and which the app draws itself
SC = 1.1
stack, shown = [], []
for e in PARTS:
    while stack and stack[-1]['depth'] >= e['depth']:
        stack.pop()
    parent = stack[-1] if stack else None
    if e['kind'] == 'app' or parent is None or parent['kind'] == 'app' or parent.get('mod') in CONTAINERS:
        shown.append(e)
    stack.append(e)
LC = [CROP[0] - 170, CROP[1], CROP[2] + 170, CROP[3]]   # (kept for older callers)
H2 = 'margin: 0; font-size: 24px; line-height: 1.25; font-weight: 600; letter-spacing: -0.01em; color: #222222'
H3 = 'margin: 0; font-size: 16px; font-weight: 600; color: #222222'
TAGW = 190   # a margin on the right of each close-up, for the tags of short pieces


def inside(e, b):
    x, y, w, h = e['box']; bx, by, bw, bh = b
    return x >= bx - 1 and y >= by - 1 and x + w <= bx + bw + 1 and y + h <= by + bh + 1


def figma_tag(X, Y, name, level, color=None, side='above'):
    """Figma's component label: a small filled tag with the piece's glyph and name."""
    c = color or LEVELS[level][1]
    pos = {'above': f'left: {X}px; top: {Y}px; transform: translateY(-100%)', 'inside': f'left: {X}px; top: {Y}px; transform: translate(-100%, 0)',
           'right': f'left: {X}px; top: {Y}px; transform: translateY(-50%)'}[side]
    return (f'<div style="position: absolute; {pos}; display: inline-flex; align-items: center; gap: 4px; background: {c}; color: #ffffff; '
            f'font: 600 11px/14px Inter, sans-serif; padding: 2px 6px; border-radius: 4px; white-space: nowrap">{glyph(level) if level else ""}{name}</div>')


def closeup(b, scale_want, room, marks_fn, tagw=TAGW):
    """A block cut out of the screen, with room on the right for tags; marks_fn draws in its coordinates."""
    bx, by, bw, bh = b
    crop = [bx - 24, by - 28, bw + 48 + tagw, bh + 56]
    sc = fit(scale_want, crop[2], room)
    return (f'<div style="position: relative; width: {crop[2] * sc:.0f}px; height: {crop[3] * sc:.0f}px; flex-shrink: 0">{shot(R["screen"], crop, sc)}'
            f'<div style="position: absolute; left: 0; top: 0">{marks_fn(crop, sc)}</div></div>')


def piece_marks(blockbox):
    def draw(crop, sc):
        out = ''
        for e in shown:
            if not inside(e, blockbox) or e.get('isColumn'):
                continue
            x, y, w, h = e['box']
            X, Y, W, H = (x - crop[0]) * sc, (y - crop[1]) * sc, w * sc, h * sc
            name, lv = part_name(e)
            c = LEVELS[lv][1]
            if e['kind'] == 'ui':
                out += bb.box(X, Y, W, H, f'border: 1.5px solid {c}; border-radius: 3px; background: rgba(151, 71, 255, 0.04)')
                # tall pieces carry their tag inside, top right; short ones in the right margin, like a Figma label
                out += figma_tag(X + W - 3, Y + 3, name, lv, side='inside') if H >= 28 else figma_tag((crop[2] - TAGW + 12) * sc, Y + H / 2, name, lv, side='right')
                if H < 28:
                    out += bb.box(X + W, Y + H / 2, max((crop[2] - TAGW + 12) * sc - X - W, 0), 1, f'border-top: 1px dotted {c}')
            else:
                out += bb.box(X - 4, Y - 4, W + 8, H + 8, f'border: 1.5px dashed {c}; border-radius: 5px')
                out += figma_tag(X - 4, Y - 6, name, lv)
        for e in RESTYLED:
            if not inside(e, blockbox):
                continue
            x, y, w, h = e['box']
            X, Y = (x - crop[0]) * sc, (y - crop[1]) * sc
            out += bb.box(X - 3, Y - 3, w * sc + 6, h * sc + 6, f'border: 2px solid {bb.RED}; border-radius: 4px')
            out += figma_tag(X + w * sc + 6, Y + h * sc / 2, t('restyled by the app'), 2, color=bb.RED, side='right')
        return out
    return draw


# 3. sizes, in Figma's words: Fixed (a declaration sets it), Fill (it takes its parent's size), Hug (its content decides)
def size_line(mode, px, d, mx, e):
    if mode == 'Fixed' and d:
        c, w = who(e, d)
        return mode, f'{px:g} px', f'{tag(w, c)} {css(d["raw"])}'
    if mode == 'Fill':
        extra = ' · ' + t('capped by {who} {decl}', who=tag(who(e, mx)[1], who(e, mx)[0]), decl=css(mx["raw"])) if mx and mx.get('raw') and mx['raw'] != 'max-width: none' else ''
        return mode, f'{px:g} px', t('takes its parent’s size') + extra
    return mode, f'{px:g} px', t('set by its content')


SZC = {'Fixed': bb.RED, 'Fill': '#1961ed', 'Hug': '#1a8f4c'}
size_rows, size_marks = '', []
sized = [e for e in SP if e.get('sizing') and e['box'][2] >= 4 and (e.get('isColumn') or e is MAIN or (inside(e, (COLX, COLY, COLW, COLH)) and e['box'] != [AX, AY, AW, AH]))]
for e in sized:
    z = e['sizing']
    w_mode, w_px, w_why = size_line(z['w'], e['box'][2], z.get('wDecl'), z.get('maxW'), e)
    h_mode, h_px, h_why = size_line(z['h'], e['box'][3], z.get('hDecl'), z.get('maxH'), e)
    # the column, the app's page, or a block named by its first words (an app name may be shared with the column)
    short = t('column') if e.get('isColumn') else (t('the app’s page') if e is MAIN else (e['text'][:28] or e['tag']))
    label = short if e.get('isColumn') or e is MAIN else t('block') + ' · ' + short
    if e is not MAIN or COL_IS_PAGE:   # the page is larger than the close-up: it stays in the table
        size_marks.append((e['box'], f'{short[:18]} · {w_mode} × {h_mode}', e.get('isColumn')))
    chip = lambda m: f'<span style="background: {SZC[m]}; color: #fff; font: 600 11px/16px Inter, sans-serif; padding: 0 6px; border-radius: 4px">{m}</span>'
    size_rows += (f'<div style="display: grid; grid-template-columns: 200px 1fr 1fr; gap: 16px; padding: 10px 0; border-bottom: 1px solid #eeeeee; font-size: 13px; align-items: start">'
                  f'<span style="font-weight: 600; color: #222222">{label}</span>'
                  f'<span>{t("Width")} {chip(w_mode)} <b>{w_px}</b><br><span style="color: #555555">{w_why}</span></span>'
                  f'<span>{t("Height")} {chip(h_mode)} <b>{h_px}</b><br><span style="color: #555555">{h_why}</span></span></div>')
SZC_CROP = [CROP[0], CROP[1], CROP[2] + 330, CROP[3]]   # a margin on the right for the size tags
SZ = fit(1.0, SZC_CROP[2], AVP)
def size_overlay(crop, sc):
    out, used = '', []
    for (x, y, w, h), t, is_col in size_marks:
        X, Y, W, H = (x - crop[0]) * sc, (y - crop[1]) * sc, w * sc, h * sc
        out += bb.box(X, Y, W, H, 'outline: 1px dashed #1961ed; outline-offset: -1px')
        ty = Y + 12 if is_col else Y + H / 2           # the column's tag at its top, a block's at its middle
        while any(abs(ty - u) < 20 for u in used):     # never two tags on one line
            ty += 20
        used.append(ty)
        tx = (crop[2] - 322) * sc
        out += bb.box(min(X + W, tx), ty, max(tx - X - W, 0), 1, 'border-top: 1px dotted #1961ed')
        out += (f'<div style="position: absolute; left: {tx:.0f}px; top: {ty:.0f}px; transform: translateY(-50%); background: #1961ed; color: #fff; '
                f'font: 600 11px/16px Inter, sans-serif; padding: 1px 6px; border-radius: 4px; white-space: nowrap">{t} · {w:g} × {h:g}</div>')
    return out
s_sizes = bb.section(t('Sizes: Fixed, Fill, Hug'),
                     [t('As in Figma. <b>Fixed</b>: a declaration sets the size (who, and with what). <b>Fill</b>: the block takes its parent’s size. <b>Hug</b>: its content decides.')],
                     bb.col(f'<div style="position: relative; width: {SZC_CROP[2] * SZ:.0f}px; height: {SZC_CROP[3] * SZ:.0f}px">{shot(R["screen"], SZC_CROP, SZ)}<div style="position: absolute; left: 0; top: 0">{size_overlay(SZC_CROP, SZ)}</div></div>',
                            f'<div style="width: {AVP - 20}px; background: #ffffff; border-radius: 8px; padding: 4px 16px">{size_rows}</div>', gap=20, align='center'))


# 4. the spacing between the blocks: what the app's containers set, and the margins pieces keep around them.
#    Spacing inside a piece (its padding, its own gaps) is on the Composants board.
def between(e, p):
    host = e['box'][2] >= AW - 2 and e is not MAIN and not e.get('isColumn')   # Twenty's own wrappers around the app
    if host or p['prop'] in ('max-width', 'justify-content', 'grid-template-columns'):
        return None
    if e['kind'] in ('app', 'plain'):
        return True
    return e['kind'] == 'root' and p['prop'].startswith('margin')


FAM = {'padding-left': 'padding horizontal', 'padding-right': 'padding horizontal', 'padding-top': 'padding vertical', 'padding-bottom': 'padding vertical',
       'row-gap': 'gap vertical', 'column-gap': 'gap horizontal', 'margin-top': 'margin top', 'margin-bottom': 'margin bottom'}


def spacing_table(sel, crop, scale):
    """Figma's redlines: each spacing tinted where it is, its value written on it, coloured by who sets it.
    Returns the groups, the overlay, and a Dev Mode code panel: declarations grouped by who sets them."""
    groups, bands_html, seen = {}, '', set()
    for e in SP:
        for p in e['props']:
            if not sel(e, p):
                continue
            c, w = who(e, p)
            key = (w, p['raw'], p['value'], FAM[p['prop']])
            groups.setdefault(w, {'color': c, 'decls': {}})['decls'].setdefault((p['raw'], FAM[p['prop']]), p['value'])
            for b in e['bands']:
                if b[0] != p['prop']:
                    continue
                _, bx, by, bw, bh = b
                X, Y, W, H = (bx - crop[0]) * scale, (by - crop[1]) * scale, max(bw * scale, 1), max(bh * scale, 1)
                rgba = 'rgba(151, 71, 255, 0.22)' if c == VIOLET else f'rgba({RGB(APPC)}, 0.26)' if c == APPC else 'rgba(138, 138, 138, 0.25)'
                bands_html += bb.box(X, Y, W, H, f'background: {rgba}')
                if (bx, by, bw, bh) not in seen:
                    seen.add((bx, by, bw, bh))
                    # a gap's value sits on the gap; a padding's or margin's just outside the edge it belongs to, so it never covers text
                    pos = {'padding-left': (X, Y + H / 2, '-100%, -50%'), 'padding-right': (X + W, Y + H / 2, '0, -50%'),
                           'padding-top': (X + W / 2, Y, '-50%, -100%'), 'padding-bottom': (X + W / 2, Y + H, '-50%, 0')}.get(b[0], (X + W / 2, Y + H / 2, '-50%, -50%'))
                    bands_html += (f'<div style="position: absolute; left: {pos[0]:.0f}px; top: {pos[1]:.0f}px; transform: translate({pos[2]}); background: {c}; color: #fff; '
                                   f'font: 600 10px/14px Inter, sans-serif; padding: 0 4px; border-radius: 3px; box-shadow: 0 0 0 1.5px #fff">{p["value"]:g}</div>')
    return groups, bands_html, code_panel(groups)


GUTTER = 400   # width of the label column on the right of a redline view
HARD = t('hard-coded')


def token_of(raw):
    m = re.search(r'var\(--t-spacing-([0-9_]+)\)', raw or '')
    if m:
        return 'spacing-' + m.group(1).replace('_', '.')
    if 'var(--tw-' in (raw or ''):
        return t('Twenty UI variable')
    return HARD if re.search(r'[1-9]\d*px', raw or '') else None


def redlines(sel, crop, scale):
    """The #32451 view: every spacing hatched where it is, each element numbered, one label per spacing
    in a gutter on the right (number · kind · value · token · sides), coloured by who sets it, with a leader."""
    W0 = crop[2] * scale
    global COUNTS
    COUNTS = {}
    out, labels, nums, seen = '', [], {}, set()
    for e in SP:
        fams = {}
        for p in e['props']:
            if not sel(e, p) or not p['value']:
                continue
            c, w = who(e, p)
            k = (t(FAM[p['prop']].split(' ')[0]), p['value'], p['raw'], c)
            fams.setdefault(k, []).append(p['prop'])
            for b in e['bands']:
                if b[0] != p['prop'] or tuple(b[1:]) in seen:
                    continue
                seen.add(tuple(b[1:]))
                _, bx, by, bw, bh = b
                hatch = {APPC: RGB(APPC), VIOLET: '151, 71, 255'}.get(c, '219, 39, 119')
                tok = token_of(p['raw'])
                if tok == HARD:
                    hatch = '200, 55, 45'
                out += bb.box((bx - crop[0]) * scale, (by - crop[1]) * scale, max(bw * scale, 1), max(bh * scale, 1),
                              f'background: repeating-linear-gradient(135deg, rgba({hatch}, 0.45) 0 2px, rgba({hatch}, 0.08) 2px 7px)')
        if not fams:
            continue
        n = nums.setdefault(id(e), len(nums) + 1)
        x, y, w, h = e['box']
        X, Y = (x - crop[0]) * scale, (y - crop[1]) * scale
        out += bb.box(X, Y, w * scale, h * scale, 'outline: 1px solid rgba(34, 34, 34, 0.25); outline-offset: -1px')
        out += (f'<div style="position: absolute; left: {X - 8:.0f}px; top: {Y - 8:.0f}px; width: 16px; height: 16px; border-radius: 8px; background: #2b2f38; color: #fff; '
                f'font: 600 9px/16px Inter, sans-serif; text-align: center; box-shadow: 0 0 0 1.5px #fff">{n}</div>')
        for (fam, v, raw, c), props in fams.items():
            sides = sorted({pp.split('-')[-1] for pp in props if pp.startswith(('padding-', 'margin-'))})
            sides = '' if len(sides) in (0, 4) else ' · ' + '/'.join(sides)
            tok = token_of(raw)
            col = bb.RED if tok == HARD else c
            # the label sits level with the band it describes
            band = next((b for b in e['bands'] if b[0] in props), None)
            cy = ((band[2] + band[4] / 2) if band else (y + h / 2)) - crop[1]
            labels.append([cy * scale, f'{n} · {fam} {v:g} · {tok or "—"}{sides}', col])
            COUNTS[col] = COUNTS.get(col, 0) + 1
    labels.sort(key=lambda l: l[0])
    last = -1e9
    for cy, text, col in labels:
        ly = max(cy - 9, last + 22)
        last = ly
        out += bb.box(W0, cy, 24, 1, f'border-top: 1px dotted {col}')
        out += bb.box(W0 + 24, min(cy, ly + 9), 1, abs(ly + 9 - cy) + 1, f'background: {col}; opacity: 0.5')
        out += (f'<div style="position: absolute; left: {W0 + 32:.0f}px; top: {ly:.0f}px; height: 18px; padding: 0 6px; border-radius: 3px; background: {col}; color: #fff; '
                f'font: 600 10px/18px ui-monospace, Menlo, monospace; white-space: nowrap">{text}</div>')
    height = max(crop[3] * scale, last + 30)
    return (f'<div style="position: relative; width: {W0 + GUTTER:.0f}px; height: {height:.0f}px; flex-shrink: 0">'
            f'<div style="position: absolute; left: 0; top: 0">{shot(R["screen"], crop, scale)}</div><div style="position: absolute; left: 0; top: 0">{out}</div></div>'), len(labels), dict(COUNTS)


def legend_by(counts):
    """The author legend, each colour with how many it covers on this view."""
    items = [(APPC, APPN, t('set by the app')), (VIOLET, 'Twenty UI', t('set by a Twenty UI piece')), (bb.RED, t('Hard-coded'), t('a px value, no token')),
             (TEAL, 'twenty-front', t('Twenty’s own code: never appears in an app'))][:3 if FRONT_MODE else 4]
    out = ''
    for c, name, d in items:
        n = counts.get(c, 0)
        out += (f'<span style="display: inline-flex; gap: 6px; align-items: center"><span style="background: {c}; color: #fff; font: 600 11px/18px ui-monospace, Menlo, monospace; padding: 0 6px; border-radius: 3px">{name} · {n}</span>{d}</span>')
    return f'<div style="display: flex; gap: 20px; flex-wrap: wrap; font-size: 13px; color: #444444">{out}</div>'


def code_panel(groups):
    """Figma Dev Mode's code panel: one block per author, its CSS as written, the value it resolves to."""
    out = ''
    for w, g in groups.items():
        lines = ''.join(f'<div style="display: flex; justify-content: space-between; gap: 12px; align-items: baseline"><span>{css_inline(raw)}</span>'
                        f'<span style="color: #8a8a8a; white-space: nowrap">{fam} · {v:g} px</span></div>' for (raw, fam), v in g['decls'].items())
        out += (f'<div style="display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-bottom: 1px solid #ececf0">'
                f'<div style="color: {g["color"]}; font-weight: 600">/* {w} */{sb(w.split(" · ", 1)[1], True) if w.startswith("Twenty UI · ") else ""}</div>{lines}</div>')
    return (f'<div style="background: #fafafb; border: 1px solid #e6e6ea; border-radius: 8px; font: 12px/20px ui-monospace, Menlo, monospace; color: #222222; overflow: hidden">'
            f'<div style="padding: 6px 12px; border-bottom: 1px solid #e6e6ea; color: #8a8a8a; font: 600 11px Inter, sans-serif">Code · CSS</div>{out}</div>')


def css_inline(raw):
    """css() without its box, for the code panel."""
    return css(raw).replace('display: inline-block;', 'display: inline;').replace('background: #f6f6f8; border: 1px solid #ebebef; border-radius: 5px; padding: 1px 7px;', 'background: none; padding: 0;')


grids = ''
for e in SP:
    g = next((p for p in e['props'] if p['prop'] == 'grid-template-columns' and p['src'] == 'app'), None)
    if not g:
        continue
    x, y, w, h = e['box']
    cols = [float(c.rstrip('px')) for c in g['value'].split()]
    gp = next((p for p in e['props'] if p['prop'] == 'column-gap'), None)
    gap = gp['value'] if gp else 0
    gc, gw = who(e, gp) if gp else (GREY, '—')
    gtok = token_of(gp['raw']) if gp else None
    gcol = bb.RED if gtok == HARD else gc
    GS, cx, dims = fit(1.3, w, AV), 0, ''
    for k, cw in enumerate(cols):
        dims += bb.dim(cx * GS, (cx + cw) * GS, t('column {n} · {v} px', n=k + 1, v=f'{cw:.0f}'), y=h * GS + 10)
        dims += bb.box(cx * GS, 0, cw * GS, h * GS, f'border: 1px dashed {PINK}')
        if k < len(cols) - 1:
            gh = {APPC: RGB(APPC), VIOLET: '151, 71, 255'}.get(gcol, '200, 55, 45')
            dims += bb.box((cx + cw) * GS, 0, gap * GS, h * GS, f'background: repeating-linear-gradient(135deg, rgba({gh}, 0.5) 0 2px, rgba({gh}, 0.1) 2px 7px)')
            dims += bb.dim((cx + cw) * GS - 30, (cx + cw + gap) * GS + 30, f'gap {gap:.0f} · {gtok or "—"}', y=-58, color=gcol)
        cx += cw + gap
    grids += (bb.col(f'<div style="font-size: 14px; font-weight: 600; color: #222222">{t("Grid")}: {APP.get(f"{e["tag"]}:{e["text"]}", t("grid"))}</div>',
                     f'<div style="font-size: 13px">{tag(APPN, APPC)} · {css(g["raw"])} <span style="color: #8a8a8a">→ {g["value"]}</span></div>'
                     + (f'<div style="font-size: 13px">{tag(gw.split(" · ")[0], gcol)} · {css(gp["raw"])} <span style="color: #8a8a8a">→ {gap:g} px · {gtok or "—"}</span></div>' if gp else ''),
                     f'<div style="position: relative; margin-top: 64px; width: {w * GS:.0f}px; height: {h * GS + 64:.0f}px">{shot(R["screen"], [x, y, w, h], GS)}<div style="position: absolute; left: 0; top: 0">{dims}</div></div>', gap=6))
SC4 = fit(1.5, CROP[2], AV - GUTTER)
view4, n4, c4 = redlines(lambda e, p: between(e, p) and not (e is MAIN and p['prop'].startswith('padding')), CROP, SC4)
legend4 = legend_by(c4)
s4 = (f'<section style="display: flex; flex-direction: column; gap: 14px"><h2 style="{H2}">{t("The blocks: margins, paddings, gaps")}</h2>'
      + bb.bullets([t('{n} spacings between the blocks, vertical and horizontal. Each element has a number; on the right, for each: what, how much, which token, which sides. Spacing inside the pieces is on the Components board.', n=n4)])
      + legend4
      + f'<div style="margin-top: 8px">{view4}</div>'
      f'<div style="margin-top: 24px">{grids}</div></section>')
# the layout scorecard: three measured ratios and three checks, each tied to a Twenty rule
def lcard(value, label, how, good):
    c = '#1a8f4c' if good else bb.RED
    return (f'<div style="flex: 1; min-width: 200px; background: #f7f7f9; border-radius: 12px; padding: 18px 20px; display: flex; flex-direction: column; gap: 6px">'
            f'<div style="font: 700 30px/1 Inter, sans-serif; color: {c}">{value}</div><div style="font-size: 15px; font-weight: 600; color: #222222">{label}</div>'
            f'<div style="font-size: 12px; line-height: 1.5; color: #666666">{how}</div></div>')
lay = [p for e in SP for p in e['props'] if p['prop'].startswith(('padding', 'margin', 'row-gap', 'column-gap')) and between(e, p) and p['raw']]
l_tok = sum(1 for p in lay if 'var(' in p['raw'])
l_grid = sum(1 for p in lay if p['value'] == 2 or p['value'] % 4 == 0)
def app_px(d):
    return d and d.get('src') == 'app' and re.search(r'\d+px', d.get('raw') or '')
fixed_by_app = [e for e in sized if app_px(e['sizing'].get('wDecl')) or app_px(e['sizing'].get('maxW')) or app_px(e['sizing'].get('hDecl'))]
centred = not COL_IS_PAGE and lfree > 0 and abs(lfree - rfree) <= 2
multi_col = [p for e in SP for p in e['props'] if p['prop'] == 'grid-template-columns' and p['src'] == 'app' and len(p['value'].split()) > 1]
width_by_app = [p for e in SP for p in e['props'] if p['prop'] in ('max-width', 'width') and app_px(p)] + [e for e in fixed_by_app]
def pct2(a, b):
    return f'{round(100 * a / b)} %' if b else '—'
yes_no = lambda ok, y, n: y if ok else n
s_score = (f'<section style="display: flex; flex-direction: column; gap: 14px"><h2 style="{H2}">{t("Summary")}</h2>'
           f'<div style="display: flex; gap: 16px; flex-wrap: wrap">'
           + lcard(pct2(l_tok, len(lay)), t('Spacing in tokens'), t('{a} of {b} margins, paddings and gaps between the blocks', a=l_tok, b=len(lay)), l_tok == len(lay))
           + lcard(pct2(l_grid, len(lay)), t('Spacing on the 4 grid'), t('{a} of {b} are 2, 4, 8, 12, 16…', a=l_grid, b=len(lay)), l_grid == len(lay))
           + lcard(pct2(len(sized) - len(fixed_by_app), len(sized)), t('Sizes not fixed by the app'), t('{a} blocks of {b} in Fill or Hug, with no value set by the app', a=len(sized) - len(fixed_by_app), b=len(sized)), not fixed_by_app)
           + '</div><div style="display: flex; gap: 16px; flex-wrap: wrap">'
           + lcard(yes_no(not centred, t('Yes'), t('No')), t('Left-aligned'), yes_no(not centred, t('the content starts at the left edge'), t('centred column ({l} and {r} px)', l=lfree, r=rfree)), not centred)
           + lcard(yes_no(not multi_col, t('Yes'), t('No')), t('One column'), yes_no(not multi_col, t('fields follow one another'), t('grid set by the app: ') + ', '.join(p['value'] for p in multi_col)), not multi_col)
           + lcard(yes_no(not width_by_app, t('No'), t('Yes')), t('Width set by the app'), yes_no(not width_by_app, t('it will come from the framework'), t('the app sets its own width')), not width_by_app)
           + '</div></section>')
files[f'{PRE}Layout'] = (board('Layout', t('Layout'), s_score + s1 + s2 + s_sizes + s4, 3000, w=1600), 3000)

# ---------- 6 · Composants et tokens: each block, its pieces, its verdict; then the tokens read in the code ----------
GL = {'ui_c': ('◆', '#6d28d9', 3), 'ui_p': ('◇', VIOLET, 2), 'app': ('▭', APPC, 4), 'front': ('◆', TEAL, 3)}
SRC = {'ui': ('Twenty UI', VIOLET), 'front': ('twenty-front', TEAL), 'app': (APPN, APPC)}


def src_chip(k):
    t, c = SRC[k]
    return f'<span style="display: inline-block; min-width: 74px; color: {c}; font: 600 12px/20px Inter, sans-serif">{t}</span>'


# where each piece comes from: the screen with every piece framed and tagged, then one line per piece
SCP = fit(1.6, CROP[2], AVP - 260)
def tagw(name):
    return 26 + 6.6 * len(name)
over, placed, rows, seen_names, ptags = '', [], '', {}, []
for e in shown:
    if e.get('isColumn') or e is MAIN:
        continue
    x, y, w, h = e['box']
    X, Y, W, H = (x - CROP[0]) * SCP, (y - CROP[1]) * SCP, w * SCP, h * SCP
    name, lv = part_name(e)
    c = LEVELS[lv][1] if e['kind'] == 'ui' else APPC
    if e['kind'] == 'ui':
        over += bb.box(X, Y, W, H, f'border: 1.5px solid {c}; border-radius: 3px; background: {c}0d')
    else:
        over += bb.box(X - 4, Y - 4, W + 8, H + 8, f'border: 1.5px dashed {c}; border-radius: 5px')
    if name in seen_names:      # one tag per kind of piece, like #32451: the frame says the rest
        continue
    # the tag goes in a gutter on the right, level with its piece, with a leader: never over the screen
    ptags.append((Y + min(H, 40) / 2, X + W, name, lv if e['kind'] == 'ui' else 4, c))
    seen_names.setdefault(name, (e, lv))
RESTYLE_KINDS, _tagged = {}, set()
for e in RESTYLED:
    k = (MODS.get(e['mod'], e['part']), e['part'], e['restyled'].split(';')[0])
    RESTYLE_KINDS[k] = RESTYLE_KINDS.get(k, 0) + 1
for e in RESTYLED:
    x, y, w, h = e['box']
    X, Y = (x - CROP[0]) * SCP, (y - CROP[1]) * SCP
    over += bb.box(X - 3, Y - 3, w * SCP + 6, h * SCP + 6, f'border: 2px solid {bb.RED}; border-radius: 4px')
    if (e['mod'], e['part']) in _tagged:      # one tag per kind of restyled piece: the red frames say the rest
        continue
    _tagged.add((e['mod'], e['part']))
    ptags.append((Y + h * SCP / 2, X + w * SCP + 3, t('restyled by the app') + ' · ' + e['part'], None, bb.RED))
W0P = CROP[2] * SCP
last = -1e9
for cy, ex, name, lv, c in sorted(ptags):
    ly = max(cy, last + 22)
    last = ly
    over += bb.box(ex, cy, max(W0P + 16 - ex, 0), 1, f'border-top: 1px dotted {c}')
    over += bb.box(W0P + 16, min(cy, ly), 1, abs(ly - cy) + 1, f'background: {c}; opacity: 0.6')
    over += bb.box(W0P + 16, ly, 10, 1, f'border-top: 1px dotted {c}')
    over += figma_tag(W0P + 28, ly, name, lv, color=c, side='right')
PH = max(CROP[3] * SCP, last + 20)
restyled_by = {}
for e in RESTYLED:
    restyled_by.setdefault(MODS.get(e['mod'], e['part']), []).append(e['restyled'].split(';')[0])
PILL = lambda t, c: f'<span style="margin-left: auto; height: 20px; padding: 0 8px; border-radius: 10px; background: {c}1a; color: {c}; font: 500 11px/20px Inter, sans-serif; white-space: nowrap">{t}</span>'
for name, (e, lv) in seen_names.items():
    if e['kind'] == 'ui':
        c = LEVELS[lv][1]
        where = f'{t("component") if lv == 3 else t("primitive")} · twenty-ui/{"components" if lv == 3 else "primitives"}'
        pill = PILL(t('restyled by the app') + ' · ' + restyled_by[name][0], bb.RED) if name in restyled_by else PILL(t('as is'), GREY)
        sbl = sb(name)
    else:
        c, where, sbl = APPC, t('assembly · drawn by the app'), ''
        pill = PILL(t('custom'), APPC)
    rows += (f'<div style="display: flex; align-items: center; gap: 8px; min-height: 32px; border-bottom: 1px solid #ebebeb">{glyph(lv if e["kind"] == "ui" else 4, c, 14)}'
             f'<span style="font-size: 13px; font-weight: 600; color: #222222">{name}</span>'
             f'<span style="font: 11px ui-monospace, Menlo, monospace; color: {c}">{where}</span>{sbl}{pill}</div>')
# nested pieces the frames hide: restyled ones still need their line
for name, decls in restyled_by.items():
    if name not in seen_names:
        rows += (f'<div style="display: flex; align-items: center; gap: 8px; min-height: 32px; border-bottom: 1px solid #ebebeb">{glyph(2, VIOLET, 14)}'
                 f'<span style="font-size: 13px; font-weight: 600; color: #222222">{name}</span><span style="font: 11px ui-monospace, Menlo, monospace; color: {VIOLET}">{t("primitive · inside a piece")}</span>{sb(name)}'
                 f'{PILL(t("restyled by the app") + " · " + decls[0], bb.RED)}</div>')
n_tq = sum(1 for n, (e, lv) in seen_names.items() if e['kind'] == 'ui' and n not in restyled_by)
n_sm = sum(1 for n, (e, lv) in seen_names.items() if e['kind'] != 'ui')
# twenty-front equivalents: a primitive the app assembles by hand may already exist, complete, in Twenty's own code.
# An app cannot import it; the finding is that it is worth exposing in Twenty UI.
FRONT = pathlib.Path(os.environ['TWENTY_REPO']) / 'packages/twenty-front/src/modules/ui' if os.environ.get('TWENTY_REPO') and not FRONT_MODE else None
ADDS = ['label', 'description', 'error', 'fullWidth', 'withSearchInput', 'placeholder', 'disabled', 'hint', 'info']
# a style the app's code puts on a Twenty UI piece: read in the code, since the page does not always show which piece it is
CODE_RESTYLES = {}
for f in ([HERE / c for c in R.get('code', [])]):
    src_ = f.read_text()
    ui_names = set(re.findall(r'\b([A-Z]\w+)\b', ' '.join(re.findall(r'import\s*\{([^}]*)\}\s*from\s*[\'"]twenty-ui/[^\'"]+[\'"]', src_))))
    for m in re.finditer(r'<([A-Z]\w*)((?:\.\w+)?)\b((?:[^<>]|=>)*?)\bstyle=\{', src_, re.S):
        if m.group(1) not in ui_names:
            continue
        after = src_[m.end():m.end() + 200]
        keys = re.findall(r'(\w+)\s*:', after.split('}}')[0]) if after.lstrip().startswith('{') else [after.split('}')[0].strip()]
        CODE_RESTYLES.setdefault(m.group(1), []).append((m.group(1) + m.group(2), f'{f.name}:{src_[:m.start()].count(chr(10)) + 1}', ', '.join(keys[:4])))
    for m in re.finditer(r'styled\((\w+)\)`([^`]*)`', src_):
        if m.group(1) in ui_names:
            keys = re.findall(r'^\s*([a-z-]+)\s*:', m.group(2), re.M)
            CODE_RESTYLES.setdefault(m.group(1), []).append((m.group(1), f'{f.name}:{src_[:m.start()].count(chr(10)) + 1}', 'styled() · ' + ', '.join(keys[:4])))
equiv_rows, equiv_of, equiv_hot = '', {}, []
if FRONT and FRONT.exists():
    comps = [f for f in FRONT.rglob('components/*.tsx') if '.stories.' not in f.name and '.test.' not in f.name and '__' not in str(f)]
    used_prims = {}
    for e in _ALL:
        if e['kind'] == 'ui' and MLEV.get(e['mod'], 2) == 2:
            base = MODS.get(e['mod'], e['part']).split('.')[0].split(' ')[0]
            used_prims[base] = used_prims.get(base, 0) + 1
    rows_ = []
    for base, n in used_prims.items():
        hits = sorted((f for f in comps if f.stem.lower() in (base.lower(), 'text' + base.lower())), key=lambda f: len(f.stem))[:2]
        if not hits:
            continue
        equiv_of[base] = hits[0].stem
        # the field around a control (Field.Root, Field.Label) is part of what the complete component carries
        proof = CODE_RESTYLES.get(base, []) + (CODE_RESTYLES.get('Field', []) if base == 'Input' else [])
        hot = bool(proof)
        if hot:
            equiv_hot.append(base)
        cells = ''
        for f in hits:
            src_ = f.read_text()
            adds = [a for a in ADDS if re.search(r'\b' + a + r'\b\s*[,?:=]', src_)]
            rel = f.relative_to(pathlib.Path(os.environ['TWENTY_REPO']))
            cells += (f'<div style="display: flex; flex-direction: column; gap: 2px"><span><b style="color: {TEAL}">{f.stem}</b> '
                      f'<a href="https://github.com/twentyhq/twenty/blob/main/{rel}" style="font: 11px ui-monospace, Menlo, monospace; color: {TEAL}; text-decoration: none">{str(rel).replace("packages/twenty-front/src/modules/", "@/")} ↗</a></span>'
                      f'<span style="font: 11px ui-monospace, Menlo, monospace; color: #666666">{t("carries")}: {", ".join(adds) or "—"}</span></div>')
        seen_p, plines = set(), ''
        for piece_, where_, keys_ in proof:
            if (piece_, keys_) in seen_p:
                continue
            seen_p.add((piece_, keys_))
            plines += f'<div style="font: 11px/16px ui-monospace, Menlo, monospace; color: {bb.RED}">{piece_} · style: {keys_} <span style="color: #8a8a8a">· {where_}</span></div>'
        state = (f'<div style="display: flex; flex-direction: column; gap: 4px"><span style="color: {bb.RED}; font-weight: 600">{t("restyled in the app")}</span>{plines}</div>' if hot
                 else f'<span style="color: #8a8a8a">{t("100 % Twenty UI: nothing to do")}</span>')
        rows_.append((not hot, f'<div style="display: grid; grid-template-columns: 200px minmax(0, 1fr) 380px; gap: 16px; align-items: start; padding: 12px 0; border-bottom: 1px solid #ebebeb; font-size: 13px; {"" if hot else "opacity: 0.6"}">'
                      f'<span style="display: inline-flex; align-items: center; gap: 6px; font-weight: 600; color: #222222">{glyph(2, VIOLET, 14)}{base} <span style="font-weight: 400; color: #8a8a8a">×{n}</span>{sb(base, True)}</span>'
                      f'<div style="display: flex; flex-direction: column; gap: 8px">{cells}</div>{state}</div>'))
    equiv_rows = ''.join(r_ for _, r_ in sorted(rows_, key=lambda x: x[0]))
s_equiv = ''
if equiv_rows:
    s_equiv = (f'<h2 style="{H2}; margin-top: 32px">{t("Restyled, though twenty-front already has it")}</h2>'
               + bb.bullets([t('A piece that is 100 % Twenty UI needs nothing. What matters: a Twenty UI primitive the app restyles (read in its code) while Twenty’s own code has the complete component of the same name. An app cannot import twenty-front: each red line is a candidate to expose in Twenty UI.')])
               + f'<div style="display: flex; flex-direction: column">{equiv_rows}</div>')
plegend = ''.join(f'<span style="display: inline-flex; gap: 6px; align-items: center"><span style="background: {c}; color: #fff; font: 600 11px/18px ui-monospace, Menlo, monospace; padding: 0 6px; border-radius: 3px">{t} · {n}</span>{d}</span>'
                  for c, t, n, d in [(VIOLET, 'Twenty UI', n_tq, t('library piece, as is')), (APPC, APPN, n_sm, t('assembly drawn by the app')),
                                     (bb.RED, t('Restyled'), len(restyled_by), t('Twenty UI piece altered by the app')), (TEAL, 'twenty-front', len(equiv_hot), t('restyled pieces that already exist there, complete') if equiv_of else t('never in an app'))][:3 if FRONT_MODE else 4])
plegend = f'<div style="display: flex; gap: 20px; flex-wrap: wrap; font-size: 13px; color: #444444">{plegend}</div>'
vrows = ''
for blk in R['blocks']:
    color, vname = VERDICT[blk['verdict']]
    vrows += (f'<div style="display: grid; grid-template-columns: 220px 110px minmax(0, 1fr); gap: 16px; align-items: baseline; padding: 12px 0; border-bottom: 1px solid #ebebeb">'
              f'<span style="font-size: 14px; font-weight: 600; color: #222222">{blk["n"]} · {blk["name"]}</span>'
              f'<span><span style="background: {color}; color: #fff; font: 600 11px/14px Inter, sans-serif; padding: 2px 6px; border-radius: 4px">{vname}</span></span>'
              f'<span style="font-size: 14px; line-height: 1.55; color: #333333">{blk["note"]} <span style="font: 12px ui-monospace, Menlo, monospace; color: {GREY}">{blk["file"]}</span></span></div>')
s3 = (f'<section style="display: flex; flex-direction: column; gap: 14px"><h2 style="{H2}">{t("Where each piece comes from")}</h2>'
      + bb.bullets([t('Read in the running app: a Twenty UI piece carries the class of its CSS module, what the app draws carries its inline style.')]
                   + [t('{tag}: {name} ({part}) gets {decl}. A restyled piece no longer follows Twenty UI’s updates.', tag=tag(t("Restyled by the app"), bb.RED), name=k[0], part=k[1] + (f' ×{n}' if n > 1 else ''), decl=css(k[2]))
                      for k, n in RESTYLE_KINDS.items()])
      + plegend
      + bb.col(f'<div style="position: relative; width: {W0P + 240:.0f}px; height: {PH:.0f}px"><div style="position: absolute; left: 0; top: 0">{shot(R["screen"], None, SCP)}</div><div style="position: absolute; left: 0; top: 0">{over}</div></div>',
               f'<div style="display: flex; flex-direction: column; width: {W0P + 240:.0f}px; margin-top: 8px">{rows}</div>', gap=12, align='center')
      + s_equiv
      + f'<h2 style="{H2}; margin-top: 32px">{t("Verdict per block")}</h2><div style="display: flex; flex-direction: column">{vrows}</div></section>')

# tokens and hard values, read in the screen's code
src = [HERE / f for f in R['code']] if 'code' in R else []
used, hard = {}, []
for f in src:
    for n, line in enumerate(f.read_text().splitlines(), 1):
        for tk in re.findall(r'theme\.([a-zA-Z.]+(?:\[\d+\])?)', line):
            used[tk] = used.get(tk, 0) + 1
        for prop, v in re.findall(r'\b(maxWidth|minWidth|width|height|maxHeight|padding|margin|gap|fontSize|borderRadius|top|left)\s*:\s*(\d+)(?:px)?(?![\w%.])', line):
            if v != '0':
                hard.append(f'<code>{prop}: {v}</code> · {f.name}:{n}')
tok = [t('Theme tokens: ') + ' '.join(f'<span style="background: #e8f1fe; color: #1961ed; border-radius: 3px; padding: 1px 5px; font: 12px ui-monospace, Menlo, monospace">theme.{tk}</span>{" ×%d" % c if c > 1 else ""}' for tk, c in sorted(used.items()))] if used else []
tok += ([tag(t('Hard-coded values'), bb.RED) + ': ' + ' · '.join(css(h.split(' · ')[0].replace('<code>', '').replace('</code>', '') + 'px') + f' <span style="color: #8a8a8a">{h.split(" · ")[1]}</span>' for h in hard)] if hard else [t('No hard-coded value in the style.')])
tok_app = tok + [f'{tag(t("Restyled piece"), bb.RED)}: {k[0]} ({k[1]}{" ×%d" % n if n > 1 else ""}) · {css(k[2])}' for k, n in RESTYLE_KINDS.items()] + R.get('token_notes', [])
H7 = 300 + max(CROP[3], 150 * len(R['blocks'])) + 260 + 40 * len(tok)
# levels 1 to 5, from the token to the page
bylev = {l: [] for l in LEVELS}
for e in PARTS:
    if e['kind'] == 'ui' or e['kind'] == 'app':
        n, l = part_name(e)
        if n not in bylev[l]:
            bylev[l].append(n)
bylev[5] = [t('the app’s page')] + [n for n in bylev[5] if n != t('column')] + [t('column')]
bylev[1] = [u for u in sorted(used)] + ([f'{h.split(" · ")[0]} {HARD}' for h in hard] if hard else [])
LSRC = {5: 'app', 4: 'app', 3: 'ui', 2: 'ui', 1: 'ui'}
lvrows = ''.join(
    f'<div style="display: grid; grid-template-columns: 52px 120px 110px minmax(0, 1fr); gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid #eeeeee">'
    f'<span style="display: inline-flex; align-items: center; gap: 6px; font: 700 18px Inter, sans-serif; color: {LEVELS[l][1]}">{glyph(l, LEVELS[l][1], 16)}{l}</span><span style="font-size: 15px; font-weight: 600; color: {LEVELS[l][1]}">{LEVELS[l][0]}</span>{src_chip(LSRC[l]) if l > 1 else src_chip("ui").replace("Twenty UI", t("Twenty UI theme"))}'
    f'<span style="font: 12px/22px ui-monospace, Menlo, monospace; color: #444444">{" · ".join((n + sb(n, True)) if l in (2, 3) else n for n in bylev[l]) or "—"}</span></div>' for l in sorted(LEVELS, reverse=True))
SL = fit(1.4, LC[2], AV)
lvframes = ''
for e in shown:
    x, y, w, h = e['box']
    name, lv = part_name(e)
    inset = 0 if e['kind'] == 'ui' else 2 + 4 * max(0, 3 - e['depth'])
    lvframes += piece((x - LC[0]) * SL - inset, (y - LC[1]) * SL - inset, w * SL + 2 * inset, h * SL + 2 * inset, name, lv, right=e['kind'] == 'ui', show_level=True)
s0 = (f'<section style="display: flex; flex-direction: column; gap: 14px"><h2 style="margin: 0; font-size: 24px; line-height: 1.25; font-weight: 600; letter-spacing: -0.01em; color: #222222">{t("Levels, from the page to the token")}</h2>'
      + bb.bullets([t('5 page · 4 assembly (what the app composes) · 3 Twenty UI component · 2 Twenty UI primitive · 1 token. Component or primitive: by its import path (<code>twenty-ui/components/*</code> or <code>twenty-ui/primitives/*</code>).')])
      + f'<div style="max-width: 900px">{lvrows}</div>'
      + ('' if FRONT_MODE else f'<div style="font-size: 13px; color: #8a8a8a">{t("twenty-front: no piece, an app has no access to it.")}</div>') + '</section>')
SCI = fit(1.5, CROP[2], AV - GUTTER)
viewi, ni, ci = redlines(lambda e, p: between(e, p) is False, CROP, SCI)
s5 = (f'<section style="display: flex; flex-direction: column; gap: 14px"><h2 style="{H2}">Tokens</h2>'
      + f'<h3 style="{H3}; margin-top: 8px">{t("In the app’s code")}</h3>' + bb.bullets(tok_app)
      + f'<h3 style="{H3}; margin-top: 16px">{t("Inside the Twenty UI pieces: their inner spacing")}</h3>'
      + bb.bullets([t('{n} spacings of the pieces themselves: their paddings, their inner gaps. The app does not touch them.', n=ni)])
      + legend_by(ci) + f'<div style="margin-top: 8px">{viewi}</div></section>')
# the scorecard: four measured ratios, each traceable to a board, never one fuzzy "quality" mark
SPACE = ('padding', 'margin', 'row-gap', 'column-gap')
decls = [p for e in SP for p in e['props'] if p['prop'].startswith(SPACE) and p['raw'] and p['src'] != 'browser' and not (e['box'][2] >= AW - 2 and e is not MAIN and not e.get('isColumn'))]
d_tok = sum(1 for p in decls if 'var(' in p['raw'])
d_hard = sum(1 for p in decls if 'var(' not in p['raw'] and re.search(r'[1-9]\d*px', p['raw']))
n_ui = sum(1 for e in PARTS if e['kind'] == 'ui')
n_ok = sum(1 for b in R['blocks'] if b['verdict'] == 'ok')
n_hard = len(hard) + d_hard
def pct(a, b):
    return f'{round(100 * a / b)} %' if b else '—'
def scard(value, label, how, good):
    c = '#1a8f4c' if good else ('#c77700' if good is None else bb.RED)
    return (f'<div style="flex: 1; min-width: 220px; background: #f7f7f9; border-radius: 12px; padding: 18px 20px; display: flex; flex-direction: column; gap: 6px">'
            f'<div style="font: 700 34px/1 Inter, sans-serif; color: {c}">{value}</div><div style="font-size: 15px; font-weight: 600; color: #222222">{label}</div>'
            f'<div style="font-size: 12px; line-height: 1.5; color: #666666">{how}</div></div>')
# kinds of Twenty UI pieces on the screen, and those the app restyles: seen on the page, or a style= read in its code
def _piece_name(e):
    nm = MODS.get(e['mod'], e['part'])   # the module names the family; its part names the piece (Select + icon → Select.Icon)
    return nm.split('.')[0] + '.' + e['part'].capitalize() if '.' in nm and e['part'].isalpha() and e['part'].islower() else nm
_on_screen = {MODS.get(e['mod'], e['part']) for e in _ALL if e['kind'] == 'ui'}
_bases = {n.split('.')[0] for n in _on_screen} | {'Field'}
# a shared file may style pieces this screen does not show: only families present here count
KINDS_RESTYLED = {_piece_name(e) for e in RESTYLED} | {piece_ for b_, v in CODE_RESTYLES.items() if b_ in _bases for piece_, _, _ in v}
KINDS_UI = _on_screen | KINDS_RESTYLED
score = (f'<section style="display: flex; flex-direction: column; gap: 14px"><h2 style="{H2}">{t("Summary")}</h2>'
         f'<div style="display: flex; gap: 16px; flex-wrap: wrap">'
         + scard(pct(d_tok, d_tok + d_hard), t('Spacing in tokens'), t('{a} declarations of {b}, read in the page’s CSS', a=d_tok, b=d_tok + d_hard), d_hard == 0)
         + scard(pct(len(KINDS_UI - KINDS_RESTYLED), len(KINDS_UI)), t('Twenty UI pieces untouched'),
                 t('{a} kinds of pieces of {b}; restyled, on the page or in the code: {names}', a=len(KINDS_UI - KINDS_RESTYLED), b=len(KINDS_UI), names=', '.join(sorted(KINDS_RESTYLED)) or '—'), not KINDS_RESTYLED)
         + scard(pct(n_ok, len(R['blocks'])), t('Blocks right'), t('{a} of {b}, by the review’s verdict', a=n_ok, b=len(R["blocks"])), n_ok == len(R['blocks']) or (None if n_ok else False))
         + scard(str(n_hard), t('Hard-coded values'), t('in the app’s style and in its CSS'), n_hard == 0)
         + (scard(str(len(equiv_hot)), t('Restyled, yet in twenty-front'), t('primitives the app restyles while twenty-front has the complete component: ') + (', '.join(equiv_hot) or '—'), len(equiv_hot) == 0) if equiv_of else '')
         + '</div></section>')

files[f'{PRE}Components'] = (board('Components', t('Components and tokens'), score + s3 + s0 + s5, H7, w=1600), H7)

# ---------- write, and place the boards on their canvas page, side by side ----------
P.mkdir(parents=True, exist_ok=True)
if not (P / 'canvas.json').exists():
    import datetime
    (P / 'canvas.json').write_text(json.dumps({'v': 3, 'createdOnFiles': {'v': 1, 'at': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')},
                                               'title': R.get('canvas_title', 'Handoffs'), 'launch': {'view': 'canvas'}, 'pages': [], 'boards': {}, 'order': [], 'notes': {}, 'designSystems': []}, ensure_ascii=False, indent=1))
idx = json.loads((P / 'canvas.json').read_text())
if R['page'] not in [p['id'] for p in idx['pages']]:
    idx['pages'].append({'id': R['page'], 'name': R['page_name']})
x = 0
for name, (html, h) in [(f'{PRE}{b}', files[f'{PRE}{b}']) for b, _ in BOARDS]:
    (P / f'{name}.dc.html').write_text(html)
    w = int(re.search(r'width: (\d+)px', re.search(r'<div data-root style="([^"]*)"', html).group(1)).group(1))
    title = dict((f'{PRE}{b}', t) for b, t in BOARDS)[name]
    if f'{name}.dc.html' not in idx.setdefault('order', []): idx['order'].append(f'{name}.dc.html')
    idx['boards'].setdefault(f'{name}.dc.html', {}).update({'x': x, 'y': 0, 'w': w, 'h': h, 'title': title, 'page': R['page']})
    x += w + 120
(P / 'canvas.json').write_text(json.dumps(idx, ensure_ascii=False, indent=1))
import subprocess
subprocess.run(['node', str(pathlib.Path(__file__).parent / 'fit-boards.mjs'), str(P), *files], check=True, stdout=subprocess.DEVNULL)
