// Folds judge/JUDGE.md grades (<variant>/rubric-grades.jsonl) into <variant>/results.jsonl and recomputes `pass`.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const isDefined = (value) => value !== undefined && value !== null;

const computePass = ({ grade, hasRubric }) => {
  if (hasRubric && !isDefined(grade.rubric)) {
    return null;
  }
  const parts = [grade.checks, grade.behavior, hasRubric ? grade.rubric : undefined].filter(isDefined);
  return parts.every((part) => part === 1) ? 1 : 0;
};

const variantDirectory = process.argv[2];
if (!variantDirectory) {
  console.error('usage: node .claude/hillclimb/_shared/merge-rubric-grades.mjs <flow>/<variant>');
  process.exit(2);
}
const casesPath = join(dirname(variantDirectory), 'cases.json');
const cases = new Map(JSON.parse(readFileSync(casesPath, 'utf8')).map((testCase) => [testCase.id, testCase]));
const readLines = (path) => readFileSync(path, 'utf8').split('\n').filter((line) => line.trim()).map((line) => JSON.parse(line));
const grades = new Map(readLines(join(variantDirectory, 'rubric-grades.jsonl')).map((rubricGrade) => [`${rubricGrade.prompt_id}\0${rubricGrade.rep}`, rubricGrade]));
const results = readLines(join(variantDirectory, 'results.jsonl'));
const unknownCaseIds = [...new Set(results.map((row) => row.meta?.original_id ?? row.prompt_id).filter((caseId) => !cases.has(caseId)))];
if (unknownCaseIds.length > 0) {
  console.error(`results.jsonl has rows for cases not in cases.json: ${unknownCaseIds.join(', ')}`);
  process.exit(2);
}
let merged = 0;
let missing = 0;
const rows = results.map((row) => {
  const testCase = cases.get(row.meta?.original_id ?? row.prompt_id);
  const hasRubric = typeof testCase?.rubric === 'string' && testCase.rubric !== '';
  const rubricGrade = grades.get(`${row.prompt_id}\0${row.rep}`);
  // a failed or timed-out turn already scored 0; the judge does not grade it
  if (hasRubric && !row.platform_error) {
    if (rubricGrade?.rubric === 0 || rubricGrade?.rubric === 1) {
      row.grade.rubric = rubricGrade.rubric;
      row.explanation = { ...row.explanation, rubric: rubricGrade.explanation };
      merged++;
    } else {
      missing++;
    }
  }
  row.grade.pass = computePass({ grade: row.grade, hasRubric });
  return row;
});
const outputPath = join(variantDirectory, 'results.jsonl');
writeFileSync(outputPath + '.tmp', rows.map((row) => JSON.stringify(row)).join('\n') + '\n');
renameSync(outputPath + '.tmp', outputPath);
console.log(`merged ${merged} rubric grade(s); ${missing} rubric row(s) still ungraded`);
