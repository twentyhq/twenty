// twenty-handoff · export one screen of a running Twenty as self-contained HTML (computed styles inlined), for a Design canvas,
// with what the review boards need: the app's column and blocks, every spacing and who sets it, every piece.
// usage: node export-dom.mjs <outDir> <name> <url-path>
// env:
//   BASE=http://localhost:3001       the Twenty to open (default: local dev front)
//   LOGIN_EMAIL / LOGIN_PASSWORD     default: the dev seed account tim@apple.dev. The password is never printed.
//   NOLOGIN=1                        a public page: no login
//   VIEWPORT=1440x900                CLICKS='My profile|Compare'  texts clicked in order, to reach the screen
//   STEPS='fill:Website=not a url|blur|click:France|hover:Upload logo|key:Escape|wait:800'   a state, set before the export
//   BLOCKS=1                         also write <name>-blocks.json, <name>-spacing.json, <name>-parts.json
//   BLOCKS_CHILDREN=3                a column has at least this many visible children (2 for a page of two big blocks)
//   BLOCKS_POINT=900,300             a point inside the app's column · BLOCKS_MIN=220,44  left/top edges of Twenty's content area
//   PLAYWRIGHT=<path to playwright's index.mjs> if 'playwright' is not resolvable · CHROME_PATH=<a Chrome binary> optional
// Writes <name>.html, <name>-ref.png (a screenshot to compare with) and <name>-assets/ (images it uses).
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const MINKIDS_ENV = Number(process.env.BLOCKS_CHILDREN || 3);   // a column has at least this many visible children
import { mkdirSync, writeFileSync } from 'node:fs';

const [out, name, urlPath] = process.argv.slice(2);
const pageComponent = null;
const base = process.env.BASE || 'http://localhost:3001';
const [VW, VH] = (process.env.VIEWPORT || '1440x900').split('x').map(Number);

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'en-US' });
const page = await ctx.newPage();
await page.addInitScript((n) => { window.MINKIDS = n; }, MINKIDS_ENV);
if (!process.env.NOLOGIN) {
  // Twenty's sign-in: email, then password. Works on the dev front and on a local Twenty (twenty local start).
  await page.goto(`${base}/`); await page.waitForTimeout(3000);
  const withEmail = page.getByText(/Continue with Email/i); if (await withEmail.count()) await withEmail.first().click();
  const email = page.locator('input').first(); await email.waitFor({ timeout: 45000 });
  await email.fill(process.env.LOGIN_EMAIL || 'tim@apple.dev'); await email.press('Enter');
  const pw = page.locator('input[type=password]').first(); await pw.waitFor({ timeout: 20000 });
  await pw.fill(process.env.LOGIN_PASSWORD || 'tim@apple.dev'); await pw.press('Enter');
  await page.waitForURL((u) => !/\/(welcome|verify)/.test(u.pathname) && u.pathname !== '/', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(3000);
}
if (urlPath && urlPath !== '/') await page.goto(`${base}${urlPath}`, process.env.NOLOGIN ? { waitUntil: 'networkidle', timeout: 60000 } : {});
if (process.env.NOLOGIN) { const H = await page.evaluate(() => document.body.scrollHeight); for (let y = 0; y < H; y += 600) { await page.mouse.wheel(0, 600); await page.waitForTimeout(700); } await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(1500); }
await page.waitForTimeout(2500);
for (const t of (process.env.CLICKS || '').split('|').filter(Boolean)) {
  // the visible element whose own text is exactly t, clicked like a person would
  const target = page.getByText(t, { exact: true }).filter({ visible: true }).first();
  await target.waitFor({ timeout: 30000 });
  await target.click();
  await page.waitForTimeout(2000);
}
if (process.env.AFTER_WAIT) await page.waitForTimeout(Number(process.env.AFTER_WAIT));
await page.evaluate(() => { for (const el of document.querySelectorAll('div')) { if (/^Sync lost/.test((el.innerText || '').trim()) && el.getBoundingClientRect().height < 60) el.style.display = 'none'; } });
// STEPS='fill:Website=not a url|blur|hover:Upload logo|click:Country|key:Escape|wait:800' — run before the export
for (const step of (process.env.STEPS || '').split('|').filter(Boolean)) {
  const [verb, ...rest] = step.split(':'); const arg = rest.join(':');
  if (verb === 'click') await page.getByText(arg, { exact: true }).filter({ visible: true }).first().click();
  else if (verb === 'hover') await page.getByText(arg, { exact: true }).filter({ visible: true }).first().hover();
  else if (verb === 'focus') await page.getByLabel(arg, { exact: true }).first().focus();
  else if (verb === 'fill') { const [label, value] = arg.split('='); await page.getByLabel(label, { exact: true }).or(page.getByPlaceholder(label, { exact: true })).first().fill(value); }   // a field by its label, else by its placeholder
  else if (verb === 'blur') await page.evaluate(() => document.activeElement && document.activeElement.blur());
  else if (verb === 'key') await page.keyboard.press(arg);
  else if (verb === 'wait') await page.waitForTimeout(Number(arg));
  await page.waitForTimeout(400);
}
if (process.env.SEARCH) { await page.getByPlaceholder(/search/i).first().fill(process.env.SEARCH); await page.waitForTimeout(2000); }
await page.mouse.move(5, VH - 5);
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/${name}-ref.png` });
// BLOCKS=1: the page's content column (the first element, under a point of the content area, that holds 3+ visible blocks)
// and each block's box, the vertical gap to the next, and the column's own width, padding and gap. Writes <name>-blocks.json.
if (process.env.BLOCKS) {
  const blocks = await page.evaluate(([x0, y0, minX, minY]) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
    // climb from the point; candidates hold 3+ visible children; keep the outermost one that stays right of the sidebar (minX)
    let el = document.elementFromPoint(x0, y0), best = null;
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const r = e.getBoundingClientRect();
      if (r.left < minX || r.top < minY) break;
      if ([...e.children].filter(vis).length >= MINKIDS) best = e;
    }
    el = best;
    if (!el) return { debug: [...(function* () { for (let e = document.elementFromPoint(x0, y0); e; e = e.parentElement) { const r = e.getBoundingClientRect(); yield [e.tagName, Math.round(r.left), Math.round(r.top), [...e.children].filter(vis).length].join(" "); } })()] };
    const box = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; };
    const cs = getComputedStyle(el);
    const kids = [...el.children].filter(vis);
    // the page area: among the column's ancestors right of the sidebar and under the header, the innermost one as wide as the widest
    const anc = []; for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const r = e.getBoundingClientRect(); if (r.left < minX || r.top < minY) break; anc.push(e); }
    const widest = Math.max(0, ...anc.map((e) => e.getBoundingClientRect().width));
    const areaEl = anc.find((e) => e.getBoundingClientRect().width >= widest * 0.98) || el.parentElement;
    const area = areaEl ? box(areaEl) : null;
    return {
      column: { box: box(el), maxWidth: cs.maxWidth, gap: cs.rowGap, padding: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft], display: cs.display, area },
      blocks: kids.map((k, i) => { const c = getComputedStyle(k); const next = kids[i + 1];
        return { i: i + 1, text: (k.innerText || '').trim().split('\n')[0].slice(0, 40), box: box(k), display: c.display, grid: c.display === 'grid' ? c.gridTemplateColumns : null, colGap: c.columnGap,
                 gapToNext: next ? Math.round(next.getBoundingClientRect().y - k.getBoundingClientRect().bottom) : null }; }),
    };
  }, [...(process.env.BLOCKS_POINT || '900,300').split(',').map(Number), ...(process.env.BLOCKS_MIN || '220,44').split(',').map(Number)]);
  writeFileSync(`${out}/${name}-blocks.json`, JSON.stringify(blocks, null, 1));
  // every spacing inside the column (and the wrappers between it and the sidebar): who sets it, written how
  const spacing = await page.evaluate(([x0, y0, minX, minY]) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
    let col = null;
    for (let e = document.elementFromPoint(x0, y0); e && e !== document.body; e = e.parentElement) { const r = e.getBoundingClientRect(); if (r.left < minX || r.top < minY) break; if ([...e.children].filter(vis).length >= MINKIDS) col = e; }
    if (!col) return [];
    const rules = []; const take = (rs) => { for (const r of rs) { if (r.selectorText) rules.push(r); if (r.cssRules) take(r.cssRules); } }; for (const sh of [...document.styleSheets, ...(document.adoptedStyleSheets || [])]) { try { take(sh.cssRules); } catch {} }
    const SH = { 'padding-top': ['padding-block-start', 'padding-block', 'padding'], 'padding-bottom': ['padding-block-end', 'padding-block', 'padding'], 'padding-left': ['padding-inline-start', 'padding-inline', 'padding'], 'padding-right': ['padding-inline-end', 'padding-inline', 'padding'],
      'margin-top': ['margin-block-start', 'margin-block', 'margin'], 'margin-bottom': ['margin-block-end', 'margin-block', 'margin'], 'row-gap': ['gap'], 'column-gap': ['gap'] };
    const raw = (el, prop) => {
      const keys = [prop, ...(SH[prop] || [])];
      for (const k of keys) { const v = el.style.getPropertyValue(k); if (v) return { src: 'app', raw: `${k}: ${v}` }; }
      // the component's own rule (a CSS-module class) wins over a generic reset that also matches
      let hit = null, generic = null;
      for (const r of rules) { let m = false; try { m = el.matches(r.selectorText); } catch {} if (!m) continue;
        for (const k of keys) { const v = r.style.getPropertyValue(k); if (!v) continue; const h = { src: 'module', raw: `${k}: ${v}`, rule: r.selectorText }; if (/_[a-zA-Z]+_[a-z0-9]{5}_/.test(r.selectorText)) hit = h; else generic = h; break; } }
      hit = hit || generic;
      if (hit) { const mm = /_([a-zA-Z]+)_([a-z0-9]{5})_/.exec(hit.rule); if (mm) { hit.part = mm[1]; hit.module = mm[2]; } }
      if (!hit) { const mm = /_([a-zA-Z]+)_([a-z0-9]{5})_/.exec(typeof el.className === 'string' ? el.className : ''); if (mm) return { src: 'module', raw: '', part: mm[1], module: mm[2] }; }
      return hit || { src: 'browser', raw: '' };
    };
    const box = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; };
    const els = [col, ...col.querySelectorAll('*')].filter(vis);
    for (let e = col.parentElement; e && e !== document.body; e = e.parentElement) { const r = e.getBoundingClientRect(); if (r.left < minX || r.top < minY) break; els.unshift(e); }
    const res = [];
    for (const el of els) {
      const cs = getComputedStyle(el); const [x, y, w, h] = box(el); const props = []; const bands = [];
      const px = (k) => parseFloat(cs[k]) || 0;
      for (const k of ['padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-bottom', 'row-gap', 'column-gap']) {
        const v = px(k); if (!v) continue;
        const kids = [...el.children].filter(vis).map(box);
        if ((k === 'row-gap' || k === 'column-gap') && kids.length < 2) continue;
        if (k === 'row-gap' && !kids.some((b, i) => i && b[1] >= kids[i - 1][1] + kids[i - 1][3] - 1)) continue;
        if (k === 'column-gap' && !kids.some((b, i) => i && b[0] >= kids[i - 1][0] + kids[i - 1][2] - 1 && b[1] < kids[i - 1][1] + kids[i - 1][3] && kids[i - 1][1] < b[1] + b[3])) continue;
        props.push({ prop: k, value: v, ...raw(el, k) });
        if (k === 'padding-left') bands.push([k, x, y, v, h]); if (k === 'padding-right') bands.push([k, x + w - v, y, v, h]);
        if (k === 'padding-top') bands.push([k, x, y, w, v]); if (k === 'padding-bottom') bands.push([k, x, y + h - v, w, v]);
        if (k === 'margin-bottom') bands.push([k, x, y + h, w, v]); if (k === 'margin-top') bands.push([k, x, y - v, w, v]);
        if (k === 'row-gap') kids.forEach((b, i) => { if (i && b[1] >= kids[i - 1][1] + kids[i - 1][3] - 1) bands.push([k, x, b[1] - v, w, v]); });
        if (k === 'column-gap') kids.forEach((b, i) => { if (i && b[0] >= kids[i - 1][0] + kids[i - 1][2] - 1 && b[1] < kids[i - 1][1] + kids[i - 1][3] && kids[i - 1][1] < b[1] + b[3]) bands.push([k, b[0] - v, Math.min(b[1], kids[i - 1][1]), v, Math.max(b[1] + b[3], kids[i - 1][1] + kids[i - 1][3]) - Math.min(b[1], kids[i - 1][1])]); });
      }
      for (const k of ['max-width', 'grid-template-columns', 'justify-content']) {
        const v = cs[k]; if (!v || ['none', 'normal', 'flex-start'].includes(v)) continue;
        props.push({ prop: k, value: v, ...raw(el, k) });
      }
      // the full box model (margin, border, padding, content) of the column and the wrappers around it, as an inspector shows it
      const bm = (el === col || el.contains(col)) ? Object.fromEntries(['margin', 'border', 'padding'].map((k) => [k, ['top', 'right', 'bottom', 'left'].map((sd) => px(k === 'border' ? `border-${sd}-width` : `${k}-${sd}`))])) : null;
      if (bm) bm.content = [Math.round(el.clientWidth - px('padding-left') - px('padding-right')), Math.round(el.clientHeight - px('padding-top') - px('padding-bottom'))];
      // what the element is: the root of a Twenty UI piece (its CSS-module class, unlike its parent's), inside one, or set by the app (inline style)
      const modOf = (n) => { const all = n && typeof n.className === 'string' ? [...n.className.matchAll(/_([a-zA-Z]+)_([a-z0-9]{5})_/g)] : []; return all.length ? all[all.length - 1][2] : null; };
      const mod = modOf(el); const kind = mod ? (modOf(el.parentElement) === mod ? 'inside' : 'root') : (el.getAttribute('style') ? 'app' : 'plain');
      // how the column and its blocks get their size, in Figma's words: fixed by a declaration, filling the parent, or hugging the content
      let sizing = null;
      if (el === col || el.parentElement === col || el.contains(col)) {
        const pcs = el.parentElement ? getComputedStyle(el.parentElement) : null;
        const decl = (k) => { const r = raw(el, k); return r.src === 'browser' || !r.raw ? null : r; };
        const W = decl('width'), MW = decl('max-width'), MINW = decl('min-width'), H = decl('height'), MH = decl('max-height');
        const rowParent = pcs && pcs.display.includes('flex') && !pcs.flexDirection.startsWith('column');
        const grow = parseFloat(cs.flexGrow) > 0;
        const stretch = pcs && (pcs.display.includes('flex') ? (!rowParent && ['normal', 'stretch'].includes(cs.alignSelf === 'auto' ? pcs.alignItems : cs.alignSelf)) : !cs.display.startsWith('inline'));
        const wMode = W && !/%|auto/.test(W.raw) ? 'Fixed' : (W && /100%/.test(W.raw)) ? 'Fill' : (rowParent ? (grow ? 'Fill' : 'Hug') : (stretch ? 'Fill' : 'Hug'));
        const hMode = H && !/%|auto/.test(H.raw) ? 'Fixed' : (pcs && pcs.display.includes('flex') && pcs.flexDirection.startsWith('column') && grow ? 'Fill' : (H && /100%/.test(H.raw) ? 'Fill' : 'Hug'));
        sizing = { w: wMode, h: hMode, wDecl: W, maxW: MW, minW: MINW, hDecl: H, maxH: MH, parent: pcs ? `${pcs.display} ${pcs.flexDirection}` : '' };
      }
      if (props.length || bm || sizing) res.push({ sizing, kind, mod, tag: el.tagName.toLowerCase(), text: (el.innerText || '').trim().split('\n')[0].slice(0, 30), box: [x, y, w, h], isColumn: el === col, props, bands, boxModel: bm });
    }
    return res;
  }, [...(process.env.BLOCKS_POINT || '900,300').split(',').map(Number), ...(process.env.BLOCKS_MIN || '220,44').split(',').map(Number)]);
  writeFileSync(`${out}/${name}-spacing.json`, JSON.stringify(spacing, null, 1));
  const parts = await page.evaluate(([x0, y0, minX, minY]) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
    let col = null;
    for (let e = document.elementFromPoint(x0, y0); e && e !== document.body; e = e.parentElement) { const r = e.getBoundingClientRect(); if (r.left < minX || r.top < minY) break; if ([...e.children].filter(vis).length >= MINKIDS) col = e; }
    if (!col) return [];
    const modOf = (n) => { const all = n && typeof n.className === 'string' ? [...n.className.matchAll(/_([a-zA-Z]+)_([a-z0-9]{5})_/g)] : []; const m = all[all.length - 1]; return m ? [m[1], m[2]] : null; };   // the last module class names the piece (a Select trigger also carries Input's)
    const out = [];
    const walk = (n, depth, inUi) => { for (const c of n.children) { if (!vis(c) || c.getBoundingClientRect().width < 4) continue; const m = modOf(c); const r = c.getBoundingClientRect();
      const b = [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; const text = (c.innerText || '').trim().split('\n')[0].slice(0, 30);
      // a piece the app restyles: an inline style that is more than the piece's own CSS variables
      const own = (c.getAttribute('style') || '').split(';').map((d) => d.trim()).filter((d) => d && !d.startsWith('--'));
      if (m && own.length) out.push({ kind: 'restyle', part: m[0], mod: m[1], tag: c.tagName.toLowerCase(), text, box: b, depth, restyled: own.join('; ') });
      if (m && m[1] !== inUi) { out.push({ kind: 'ui', part: m[0], mod: m[1], tag: c.tagName.toLowerCase(), text, box: b, depth }); walk(c, depth + 1, m[1]); }
      // an element the app styles itself, even inside a Twenty UI piece (a Section the app fills, or an icon the app recolours)
      else if (!m && c.getAttribute('style')) { out.push({ kind: 'app', tag: c.tagName.toLowerCase(), text, box: b, depth, insideUi: !!inUi, style: c.getAttribute('style').slice(0, 160) }); walk(c, depth + 1, null); }
      else walk(c, depth + (m ? 0 : 0), m ? m[1] : inUi); } };
    const r = col.getBoundingClientRect();
    out.push({ kind: 'app', tag: col.tagName.toLowerCase(), text: 'colonne', box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], depth: 0, isColumn: true });
    walk(col, 1, null);
    // portals (an open menu, a toast) live outside the column: their pieces are recorded too, marked as such
    for (const pc of document.body.children) {
      if (pc.contains(col) || ['SCRIPT', 'STYLE', 'IFRAME', 'NOSCRIPT'].includes(pc.tagName)) continue;
      const before = out.length; walk(pc, 1, null);
      for (let i = before; i < out.length; i++) out[i].portal = true;
    }
    return out;
  }, [...(process.env.BLOCKS_POINT || '900,300').split(',').map(Number), ...(process.env.BLOCKS_MIN || '220,44').split(',').map(Number)]);
  writeFileSync(`${out}/${name}-parts.json`, JSON.stringify(parts, null, 1));
}

const res = await page.evaluate((pageComponent) => {
  const PROPS = ['mask-image', 'mask-size', 'mask-position', 'mask-repeat', 'mask-mode', 'display', 'position', 'top', 'left', 'right', 'bottom', 'transform', 'translate', 'backdrop-filter', 'box-sizing', 'width', 'height', 'min-width', 'min-height',
    'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'outline',
    'background-color', 'background-image', 'color', 'opacity', 'box-shadow',
    'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-decoration-line',
    'text-overflow', 'text-transform', 'white-space', 'overflow-x', 'overflow-y', 'vertical-align',
    'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis', 'align-items', 'align-self', 'justify-content', 'gap',
    'grid-template-columns', 'grid-template-rows', 'grid-auto-columns', 'grid-auto-flow', 'grid-column', 'grid-row',
    'object-fit', 'transform', 'fill', 'stroke', 'stroke-width', 'cursor', 'z-index'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META']);
  // default values per tag, from a clean iframe
  const ifr = document.createElement('iframe'); ifr.style.display = 'none'; document.body.appendChild(ifr);
  const dd = ifr.contentDocument; const defs = {};
  const defOf = (tag, ns) => {
    const key = (ns || '') + tag;
    if (!defs[key]) { const e = ns ? dd.createElementNS(ns, tag) : dd.createElement(tag); if (tag === 'a') e.setAttribute('href', '#'); (ns ? dd.body.appendChild(dd.createElementNS('http://www.w3.org/2000/svg', 'svg')) : dd.body).appendChild(e); const s = ifr.contentWindow.getComputedStyle(e); defs[key] = Object.fromEntries(PROPS.map((p) => [p, s.getPropertyValue(p)])); }
    return defs[key];
  };
  const nameOf = (t) => (t && (t.displayName || t.name || t.render?.displayName || t.render?.name)) || null;
  const fiberOf = (el) => el[Object.keys(el).find((k) => k.startsWith('__reactFiber$'))];
  // nearest named component owning each host element
  const partOf = (el) => {
    let f = fiberOf(el); const names = [];
    while (f && names.length < 3) { const n = nameOf(f.type); if (n && /^[A-Z]/.test(n) && !/^(Styled|Memo|Forward)/.test(n)) names.push(n); if (n === pageComponent) break; f = f.return; }
    return names[0] || null;
  };
  const imgs = [];
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const attr = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const VOID = new Set(['img', 'input', 'br', 'hr']);
  const ser = (el, inSvg) => {
    if (el.nodeType === 3) return esc(el.textContent);
    if (el.nodeType !== 1 || SKIP.has(el.tagName)) return '';
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return '';
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return '';
    const tag = el.tagName.toLowerCase();
    const svg = inSvg || tag === 'svg';
    let a = '';
    if (svg) { for (const at of el.attributes) if (!/^(class|style|data-)/.test(at.name)) a += ` ${at.name}="${attr(at.value)}"`; }
    if (!svg || tag === 'svg') {
      const d = defOf(tag, svg ? 'http://www.w3.org/2000/svg' : null);
      const textOnly = el.childNodes.length > 0 && [...el.childNodes].every((c) => c.nodeType === 3);
      // images in background-image or mask-image are exported like <img> sources, so the canvas can serve them
      const urlOut = (v) => v.replace(/url\((['"]?)([^'")]+)\1\)/g, (_, q, u) => { imgs.push(new URL(u, location.href).href); return `url(__IMG${imgs.length - 1}__)`; });
      const st = PROPS.filter((p) => !(textOnly && tag !== 'textarea' && (p === 'width' || p === 'height')) && cs.getPropertyValue(p) !== d[p])
        .map((p) => `${p}: ${urlOut(cs.getPropertyValue(p)).replace(/"/g, "'")}`).join('; ');
      // box-sizing always: the defaults are read in a quirks-mode iframe, where form controls are border-box
      const st2 = /(^|; )box-sizing:/.test(st) ? st : (st ? st + '; ' : '') + `box-sizing: ${cs.boxSizing}`;
      if (st2) a += ` style="${attr(st2)}"`;
    }
    if (tag === 'img') { imgs.push(el.currentSrc || el.src); a += ` src="__IMG${imgs.length - 1}__" alt="${attr(el.alt || '')}"`; }
    if (tag === 'canvas') { try { imgs.push(el.toDataURL('image/png')); return `<img src="__IMG${imgs.length - 1}__" alt="" style="display: block; width: ${r.width}px; height: ${r.height}px">`; } catch { return `<div style="width: ${r.width}px; height: ${r.height}px"></div>`; } }
    if (tag === 'video') { return `<div style="width: ${r.width}px; height: ${r.height}px"></div>`; }
    if (tag === 'input') { if (el.placeholder) a += ` placeholder="${attr(el.placeholder)}"`; if (el.value) a += ` value="${attr(el.value)}"`; a += ` type="${attr(el.type)}"`; }
    if (tag === 'a') a += ` href="#"`;
    if (!svg) { const p = partOf(el); if (p) a += ` data-part="${p}"`; }
    if (el.hasAttribute('data-table-row')) a += ' data-table-row=""';
    if (VOID.has(tag)) return `<${tag}${a}>`;
    const pseudo = (which) => {
      if (svg) return '';
      const ps = getComputedStyle(el, which);
      if (!ps.content || ps.content === 'none' || ps.content === 'normal' || ps.display === 'none') return '';
      const d = defOf('span', null);
      const st = PROPS.filter((p) => ps.getPropertyValue(p) !== d[p]).map((p) => `${p}: ${ps.getPropertyValue(p).replace(/"/g, "'")}`).join('; ');
      const txt = ps.content.replace(/^["']|["']$/g, '');
      return `<span style="${attr(st)}">${esc(txt)}</span>`;
    };
    const kids = [...el.childNodes].map((c) => ser(c, svg)).join('');
    // a scrolled container (a long select menu): keep what was on screen, not its first rows
    const inner = !svg && el.scrollTop > 0 ? `<div style="margin-top: -${el.scrollTop}px">${kids}</div>` : kids;
    return `<${tag}${a}>${pseudo('::before')}${inner}${pseudo('::after')}</${tag}>`;
  };
  const root = document.getElementById('root');
  // portals (an open select, a menu, a toast) live next to #root: keep the visible ones, drawn over the page
  const portals = root ? [...document.body.children].filter((c) => c !== root && !['SCRIPT', 'STYLE', 'IFRAME', 'NOSCRIPT'].includes(c.tagName) && c.getBoundingClientRect && [...c.querySelectorAll('*')].some((d) => { const r = d.getBoundingClientRect(); return r.width > 8 && r.height > 8; }))
    .map((c) => {
      // the positioner (first box with a size) is placed where the browser drew it; its content keeps its own styles
      const pos = [...c.querySelectorAll('*')].find((d) => { const r = d.getBoundingClientRect(); return r.width > 8 && r.height > 8; });
      const r = pos.getBoundingClientRect();
      return `<div style="position: absolute; left: ${r.left}px; top: ${r.top}px; width: ${r.width}px; height: ${r.height}px; z-index: 10">${[...pos.childNodes].map((k) => ser(k, false)).join('')}</div>`;
    }).join('') : '';
  const html = root ? `<div style="position: relative">${ser(root.firstElementChild || root, false)}${portals}</div>`
    : `<div style="position: relative; width: ${innerWidth}px">${[...document.body.childNodes].map((c) => ser(c, false)).join('')}</div>`;
  ifr.remove();
  return { html, imgs };
}, pageComponent);

mkdirSync(`${out}/${name}-assets`, { recursive: true });
let html = res.html;
for (const [i, src] of res.imgs.entries()) {
  let ext, body;
  if (src.startsWith('data:')) { ext = src.slice(11, src.indexOf(';')).replace('jpeg', 'jpg'); body = Buffer.from(src.split(',')[1], 'base64'); }
  else { const r = await page.request.get(src); ext = (r.headers()['content-type'] || 'image/png').split('/')[1].split(/[;+]/)[0].replace('jpeg', 'jpg'); body = await r.body(); }
  writeFileSync(`${out}/${name}-assets/img${i}.${ext}`, body);
  html = html.replaceAll(`__IMG${i}__`, `img${i}.${ext}`);
}
writeFileSync(`${out}/${name}.html`, html);
console.log(name, Math.round(html.length / 1024), 'KB,', res.imgs.length, 'images');
await browser.close();
