// Folds judge/JUDGE.md grades (<variant>/rubric-grades.jsonl) into <variant>/results.jsonl and recomputes `pass`.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const isDefined = (value) => value !== undefined && value !== null;

const computePass = ({ grade, hasRubric }) => {
  if (hasRubric && !isDefined(grade.rubric)) {
    return null;
  }
  const parts = [grade.checks, grade.behavior, hasRubric ? grade.rubric : undefined].filter(isDefined);
  return parts.every((part) => part === 1) ? 1 : 0;
};

export function mergeRubricGrades(results, suite, verdicts) {
  const cases = new Map(suite.map((testCase) => [String(testCase.id), testCase]));
  const grades = new Map(verdicts.map((verdict) => [`${verdict.prompt_id}\0${verdict.rep}`, verdict]));
  const unknownCaseIds = [...new Set(results.map((row) => String(row.meta?.original_id ?? row.prompt_id)).filter((id) => !cases.has(id)))];
  if (unknownCaseIds.length > 0) {
    throw new Error(`results.jsonl has rows for cases not in cases.json: ${unknownCaseIds.join(', ')}`);
  }
  let merged = 0;
  let missing = 0;
  const rows = results.map((result) => {
    const row = { ...result, grade: { ...result.grade } };
    const testCase = cases.get(String(row.meta?.original_id ?? row.prompt_id));
    const hasRubric = typeof testCase?.rubric === 'string' && testCase.rubric !== '';
    const rubricGrade = grades.get(`${row.prompt_id}\0${row.rep}`);
    // A failed or timed-out turn already scored 0.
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
  return { rows, merged, missing };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const variantDirectory = process.argv[2];
  if (!variantDirectory) {
    console.error('usage: node .claude/hillclimb/_shared/merge-rubric-grades.mjs <flow>/<variant>');
    process.exit(2);
  }
  const casesPath = join(dirname(variantDirectory), 'cases.json');
  const outputPath = join(variantDirectory, 'results.jsonl');
  const readLines = (path) => readFileSync(path, 'utf8').split('\n').filter((line) => line.trim()).map((line) => JSON.parse(line));
  try {
    const { rows, merged, missing } = mergeRubricGrades(
      readLines(outputPath),
      JSON.parse(readFileSync(casesPath, 'utf8')),
      readLines(join(variantDirectory, 'rubric-grades.jsonl')),
    );
    writeFileSync(outputPath + '.tmp', rows.map((row) => JSON.stringify(row)).join('\n') + '\n');
    renameSync(outputPath + '.tmp', outputPath);
    console.log(`merged ${merged} rubric grade(s); ${missing} rubric row(s) still ungraded`);
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
