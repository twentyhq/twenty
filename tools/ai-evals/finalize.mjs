import { basename, dirname } from 'node:path';

import { mergeRubricGrades } from '../../.claude/hillclimb/_shared/merge-rubric-grades.mjs';
import {
  RunError,
  digest,
  exists,
  readJson,
  readLines,
  withLock,
  writeJson,
  writeText,
} from './files.mjs';
import { jsonLines } from './merge.mjs';
import { applyResolvedChecks } from './fixture-results.mjs';
import { bindCompletionChecks } from './completion-checks.mjs';

function importVerdicts(mapping, gradesPath) {
  const submitted = gradesPath
    ? readLines(dirname(gradesPath), basename(gradesPath))
    : [];
  const grades = new Map();
  for (const { id, rubric, explanation } of submitted) {
    if (
      grades.has(id) ||
      (rubric !== 0 && rubric !== 1) ||
      (explanation !== undefined && typeof explanation !== 'string')
    ) {
      throw new RunError('Duplicate or invalid blind grade.');
    }
    grades.set(id, { rubric, explanation });
  }
  if (
    grades.size !== mapping.length ||
    mapping.some(({ id }) => !grades.has(id))
  ) {
    throw new RunError(
      'Expected exactly one blind grade for each pending result.',
    );
  }
  return mapping.map(({ id, prompt_id, rep }) => ({
    prompt_id,
    rep,
    ...grades.get(id),
  }));
}

export async function finalize({
  runDir,
  plan,
  gradesPath,
  suiteCorrections = [],
}) {
  return withLock(runDir, 'publish', async () => {
    const ready = readJson(runDir, 'merged/ready.json');
    const automated = readLines(runDir, 'merged/automated.jsonl');
    const mapping = readJson(runDir, 'blind/map.json');
    if (
      ready.hash !== plan.hash ||
      ready.resultsDigest !== digest(automated) ||
      ready.mappingDigest !== digest(mapping) ||
      ready.requestsDigest !== digest(readLines(runDir, 'blind/requests.jsonl'))
    ) {
      throw new RunError('Merged inputs changed before grading.');
    }

    const verdicts = importVerdicts(mapping, gradesPath);
    const gradesDigest = digest(verdicts);
    const resolvedDigest = digest(suiteCorrections);
    const marker = 'merged/finalized.json';
    const destination = 'merged/' + plan.variant;
    if (exists(runDir, marker)) {
      const current = readJson(runDir, marker);
      if (
        current.hash !== plan.hash ||
        current.gradesDigest !== gradesDigest ||
        (current.resolvedDigest ?? digest([])) !== resolvedDigest ||
        current.resultsDigest !==
          digest(readLines(runDir, destination, 'results.jsonl'))
      ) {
        throw new RunError('Cannot replace finalized grades.');
      }
      return current;
    }
    const { inputs, pending, standard } = bindCompletionChecks(
      readJson(runDir, 'inputs/cases.json'),
      automated,
      suiteCorrections,
    );
    const { rows, merged, missing } = mergeRubricGrades(
      applyResolvedChecks(pending, standard),
      inputs,
      verdicts,
    );
    if (
      missing ||
      merged !== mapping.length ||
      rows.some(
        ({ grade, platform_error }, index) =>
          (grade.pass !== 1 && grade.pass !== 0) ||
          (platform_error && grade.pass !== 0) ||
          (pending[index].grade.pass !== null &&
            pending[index].grade.pass !== grade.pass),
      )
    ) {
      throw new RunError('Invalid or incomplete grade join.');
    }
    const finalized = {
      hash: plan.hash,
      ...(suiteCorrections.length && { resolvedDigest }),
      resultsDigest: digest(rows),
      gradesDigest,
      merged,
    };
    writeText(
      runDir,
      destination + '/rubric-grades.jsonl',
      jsonLines(verdicts),
    );
    writeText(runDir, destination + '/results.jsonl', jsonLines(rows));
    writeJson(runDir, marker, finalized);
    return finalized;
  });
}

export function report({ runDir, plan }) {
  const marker = readJson(runDir, 'merged/finalized.json');
  const ready = readJson(runDir, 'merged/ready.json');
  const directory = 'merged/' + plan.variant;
  const rows = readLines(runDir, directory, 'results.jsonl');
  const errors = readLines(runDir, directory, 'errors.jsonl');
  const planned = plan.cases.length * plan.reps;
  if (
    marker.hash !== plan.hash ||
    ready.hash !== plan.hash ||
    marker.resultsDigest !== digest(rows) ||
    ready.errorsDigest !== digest(errors) ||
    marker.gradesDigest !==
      digest(readLines(runDir, directory, 'rubric-grades.jsonl')) ||
    rows.length !== planned ||
    rows.some(({ grade }) => grade.pass !== 1 && grade.pass !== 0)
  ) {
    throw new RunError(
      'A complete and verified grade join is required before publication.',
    );
  }

  // Never spread private rows, errors, IDs or metadata into public output.
  const passed = rows.filter(({ grade }) => grade.pass === 1).length;
  const attempts = rows.concat(errors);
  const tokens = (field) =>
    attempts.reduce((total, { usage }) => {
      const value = usage?.[field] ?? 0;
      if (
        !Number.isSafeInteger(value) ||
        value < 0 ||
        !Number.isSafeInteger(total + value)
      ) {
        throw new RunError('Invalid token count.');
      }
      return total + value;
    }, 0);
  const summary = {
    synthetic: plan.synthetic === true,
    cases: plan.cases.length,
    repetitions: plan.reps,
    planned,
    completed: rows.length,
    missing: planned - rows.length,
    pending: 0,
    passed,
    failed: rows.length - passed,
    passRate: passed / planned,
    platformErrors: rows.filter((row) => row.platform_error).length,
    missingModelEvidence: rows.filter(
      (row) => !(row.served_model_id || row.model),
    ).length,
    infrastructureErrors: errors.length,
    inputTokens: tokens('input_tokens'),
    outputTokens: tokens('output_tokens'),
    cachedInputTokens: tokens('cache_read_input_tokens'),
  };
  writeJson(runDir, 'public/summary.json', summary);
  return summary;
}
