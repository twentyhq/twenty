import assert from 'node:assert/strict';
import test from 'node:test';

import { applyCompletionChecks } from '../completion-checks.mjs';
import { digest, RunError } from '../files.mjs';

const definition = digest({ prompt: 'Synthetic task' });
const definitions = new Map([['example', definition]]);
const original = {
  status: 'ok',
  prompt_id: 'example',
  platform_error: 0,
  grade: { pass: 0, rubric: null, behavior: 1, checks: 0 },
  explanation: { checks: 'Original SQL' },
};
const evidence = {
  reason: 'supplemental-checks',
  source: digest(original),
  definition,
  checks: true,
  paused: false,
};

test('reopen only a reviewed result and retain its original grade', () => {
  const unrelated = { ...original, prompt_id: 'other' };
  const existing = { reason: 'verified-task-assignee' };
  const { pending, standard } = applyCompletionChecks(
    definitions,
    [original, unrelated],
    [evidence, existing],
  );
  assert.deepEqual(pending[0].grade, {
    pass: null,
    rubric: null,
    checks: 1,
    behavior: 1,
  });
  assert.deepEqual(pending[0].originalEvaluation, {
    grade: original.grade,
    explanation: original.explanation,
  });
  assert.equal(original.grade.pass, 0);
  assert.equal(pending[1], unrelated);
  assert.deepEqual(standard, [existing]);
});

test('a pending action or a failed receipt check still blocks completion', () => {
  for (const [checks, paused] of [
    [true, true],
    [false, false],
  ]) {
    const { pending } = applyCompletionChecks(
      definitions,
      [original],
      [{ ...evidence, checks, paused }],
    );
    assert.equal(pending[0].grade.pass, null);
    assert.equal(pending[0].grade.checks * pending[0].grade.behavior, 0);
  }
});

test('an unanswered platform failure stays at zero without needing a vote', () => {
  const failure = {
    ...original,
    platform_error: 1,
    grade: { pass: 0, rubric: null, behavior: 0, checks: null },
  };
  const { pending } = applyCompletionChecks(definitions, [failure], []);
  assert.deepEqual(pending[0].grade, { ...failure.grade, rubric: 0 });
  assert.throws(
    () => applyCompletionChecks(definitions, [failure], [evidence]),
    RunError,
  );
});

test('missing, duplicate, stale and misdirected checks stop the join', () => {
  for (const corrections of [
    [],
    [evidence, evidence],
    [{ ...evidence, source: 'different' }],
    [{ ...evidence, definition: 'unreviewed' }],
    [{ ...evidence, paused: null }],
  ])
    assert.throws(
      () => applyCompletionChecks(definitions, [original], corrections),
      RunError,
    );
});
