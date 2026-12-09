// Sets each board's height to what its content needs (+24 px), in the board and in canvas.json.
// Usage: node tools/fit-boards.mjs <project-dir> <Board> [<Board>…]   (board names without .dc.html)
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
import { readFileSync, writeFileSync } from 'node:fs';
const [P, ...names] = process.argv.slice(2);
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const p = await b.newPage({ viewport: { width: 1900, height: 1000 } });
const idx = JSON.parse(readFileSync(`${P}/canvas.json`, 'utf8'));
for (const n of names) {
  const f = `${P}/${n}.dc.html`; let s = readFileSync(f, 'utf8');
  const helmet = s.match(/<helmet>([\s\S]*?)<\/helmet>/)[1], body = s.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1];
  await p.setContent(`<!doctype html><html><head>${helmet}</head><body>${body}</body></html>`, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  const need = await p.evaluate(() => { const r = document.querySelector('[data-root]'); r.style.height = 'auto'; return r.scrollHeight; }) + 24;
  const old = Number(s.match(/<div data-root style="[^"]*?height: (\d+)px/)[1]);
  s = s.replace(/(<div data-root style="[^"]*?height: )\d+px/, `$1${need}px`).replace(`"height":${old}}`, `"height":${need}}`);
  writeFileSync(f, s);
  idx.boards[`${n}.dc.html`].h = need;
  console.log(n, old, '→', need);
}
writeFileSync(`${P}/canvas.json`, JSON.stringify(idx, null, 1));
await b.close();
