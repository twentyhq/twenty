// What changes on screen between the export at rest and each state's export.
// Usage: node diff-states.mjs <dom-dir> <width> <height> <rest> <state> [<state>…]   → JSON on stdout: { state: [{ box, texts }], "state:gone": [texts] }
// A leaf (an element with its own text, or a form control) is "changed" when no leaf at rest has the same text, colours and border.
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
import { readFileSync } from 'node:fs';
const [dir, W, H, rest, ...states] = process.argv.slice(2);
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const p = await b.newPage({ viewport: { width: +W, height: +H } });
const leaves = async (name) => {
  await p.setContent(`<!doctype html><html><body style="margin:0"><div style="position: relative; width: ${W}px; height: ${H}px; overflow: hidden; font-family: Inter, sans-serif">${readFileSync(`${dir}/${name}.html`, 'utf8')}</div></body></html>`);
  return p.evaluate(([W, H]) => [...document.querySelectorAll('body *')].flatMap((el) => {
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
    const control = ['INPUT', 'TEXTAREA'].includes(el.tagName);
    if (!own && !control) return [];
    const cs = getComputedStyle(el), b = el.getBoundingClientRect();
    // what is really visible: the element's box cut by every ancestor that clips, and by the viewport
    const r = { left: Math.max(b.left, 0), top: Math.max(b.top, 0), right: Math.min(b.right, W), bottom: Math.min(b.bottom, H) };
    for (let a = el.parentElement; a; a = a.parentElement) {
      const o = getComputedStyle(a);
      if (o.overflowX === 'visible' && o.overflowY === 'visible') continue;
      const c = a.getBoundingClientRect();
      r.left = Math.max(r.left, c.left); r.top = Math.max(r.top, c.top); r.right = Math.min(r.right, c.right); r.bottom = Math.min(r.bottom, c.bottom);
    }
    r.width = r.right - r.left; r.height = r.bottom - r.top;
    if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || +cs.opacity === 0) return [];
    const text = own || el.value || el.getAttribute('value') || '';
    return [{ text, sig: [text, cs.color, cs.borderTopColor, cs.backgroundColor, cs.boxShadow].join('|'), box: [r.left, r.top, r.width, r.height].map((v) => Math.round(v)) }];
  }), [+W, +H]);
};
const base = new Map();
for (const l of await leaves(rest)) base.set(l.sig, (base.get(l.sig) || 0) + 1);
const out = {};
for (const s of states) {
  const left = new Map(base), changed = [];
  for (const l of await leaves(s)) { const n = left.get(l.sig) || 0; if (n) left.set(l.sig, n - 1); else changed.push(l); }
  // neighbours (less than 28 px apart) form one region
  const regions = [];
  for (const l of changed) {
    const [x, y, w, h] = l.box;
    const near = regions.filter((g) => x < g.x1 + 28 && g.x0 < x + w + 28 && y < g.y1 + 28 && g.y0 < y + h + 28);
    const g = { x0: x, y0: y, x1: x + w, y1: y + h, texts: [l.text] };
    for (const o of near) { g.x0 = Math.min(g.x0, o.x0); g.y0 = Math.min(g.y0, o.y0); g.x1 = Math.max(g.x1, o.x1); g.y1 = Math.max(g.y1, o.y1); g.texts = o.texts.concat(g.texts); regions.splice(regions.indexOf(o), 1); }
    regions.push(g);
  }
  out[s] = regions.map((g) => ({ box: [g.x0, g.y0, g.x1 - g.x0, g.y1 - g.y0], texts: g.texts.slice(0, 6) }));
  // what was on screen at rest and no longer is (a filtered row, a removed label): there is nothing to frame, so it is listed
  const goneSigs = [...left.entries()].filter(([, n]) => n > 0).map(([sig]) => sig.split('|')[0]).filter(Boolean);
  out[`${s}:gone`] = [...new Set(goneSigs)].slice(0, 12);
}
console.log(JSON.stringify(out));
await b.close();
