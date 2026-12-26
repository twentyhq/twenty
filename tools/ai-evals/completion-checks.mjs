import { digest, RunError } from './files.mjs';
import {
  supplementalRubric,
  verifySupplementalCase,
} from './judgment-replay.mjs';

// The worker keeps the original suite and raw SQL grade. Only the private
// grade join substitutes the reviewed receipt checks for these six cases.
export function bindCompletionChecks(suite, automated, corrections) {
  const definitions = new Map();
  const inputs = suite.map((row) => {
    if (!verifySupplementalCase(row)) return row;
    definitions.set(row.id, digest(row));
    return { ...row, rubric: supplementalRubric(row.id) };
  });
  return {
    inputs,
    ...applyCompletionChecks(definitions, automated, corrections),
  };
}

export function applyCompletionChecks(definitions, automated, corrections) {
  const standard = [];
  const supplemental = new Map();
  for (const correction of corrections) {
    if (correction.reason !== 'supplemental-checks') {
      standard.push(correction);
      continue;
    }
    if (supplemental.has(correction.source))
      throw new RunError('Duplicate completion check');
    supplemental.set(correction.source, correction);
  }
  const pending = automated.map((result) => {
    const definition = definitions.get(result.prompt_id);
    if (!definition) return result;
    // Keep platform failures in the denominator without sending them to the judge.
    if (result.platform_error) {
      if (result.grade.pass !== 0 || result.grade.behavior !== 0)
        throw new RunError('Invalid platform failure');
      return { ...result, grade: { ...result.grade, rubric: 0 } };
    }
    const source = digest(result);
    const check = supplemental.get(source);
    if (
      result.status !== 'ok' ||
      ![0, 1].includes(result.grade.pass) ||
      result.grade.rubric !== null ||
      check?.definition !== definition ||
      typeof check.checks !== 'boolean' ||
      typeof check.paused !== 'boolean'
    ) {
      throw new RunError('Missing or inconsistent completion check');
    }
    supplemental.delete(source);
    return {
      ...result,
      originalEvaluation: {
        grade: result.grade,
        explanation: result.explanation,
      },
      grade: {
        ...result.grade,
        pass: null,
        checks: Number(check.checks),
        behavior: Number(!check.paused),
      },
      explanation: {
        ...result.explanation,
        checks: check.reason,
        behavior: check.paused ? 'action-pending' : 'completion-required',
      },
    };
  });
  if (supplemental.size) throw new RunError('Unmatched completion check');
  return { pending, standard };
}
