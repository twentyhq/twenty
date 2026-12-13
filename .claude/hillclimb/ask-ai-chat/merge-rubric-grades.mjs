// Folds judge/JUDGE.md grades (<variant>/rubric-grades.jsonl) into <variant>/results.jsonl and recomputes `pass`.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';

const variantDir = process.argv[2];
if (!variantDir) { console.error('usage: node merge-rubric-grades.mjs <flow>/<variant>'); process.exit(2); }
const cases = new Map(JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8')).map(c => [c.id, c]));
const readLines = (p) => readFileSync(p, 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
const grades = new Map(readLines(join(variantDir, 'rubric-grades.jsonl')).map(g => [`${g.prompt_id}\0${g.rep}`, g]));
let merged = 0, missing = 0;
const rows = readLines(join(variantDir, 'results.jsonl')).map(row => {
  const testCase = cases.get(row.meta?.original_id ?? row.prompt_id);
  const g = grades.get(`${row.prompt_id}\0${row.rep}`);
  if (testCase?.rubric) {
    if (g && (g.rubric === 0 || g.rubric === 1)) { row.grade.rubric = g.rubric; row.explanation = { ...row.explanation, rubric: g.explanation }; merged++; }
    else missing++;
  }
  const parts = [row.grade.checks, row.grade.behavior, testCase?.rubric ? row.grade.rubric : undefined].filter(v => v !== undefined && v !== null);
  const rubricPending = testCase?.rubric && (row.grade.rubric === null || row.grade.rubric === undefined);
  row.grade.pass = rubricPending ? null : parts.every(v => v === 1) ? 1 : 0;
  return row;
});
const out = join(variantDir, 'results.jsonl');
writeFileSync(out + '.tmp', rows.map(r => JSON.stringify(r)).join('\n') + '\n');
renameSync(out + '.tmp', out);
console.log(`merged ${merged} rubric grade(s); ${missing} rubric row(s) still ungraded`);
