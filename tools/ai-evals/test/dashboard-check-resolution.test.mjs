import assert from 'node:assert/strict';
import test from 'node:test';
import { applyResolvedChecks, resolvedCheck } from '../fixture-results.mjs';
import { digest } from '../files.mjs';
const row = {
  prompt_id: 'unrelated',
  rep: 0,
  status: 'ok',
  outcome: 'asked',
  turns: 1,
  platform_error: 0,
  grade: { pass: null, rubric: null, checks: 1, behavior: 0 },
};
const def = '0a3a3bfdd4e8d54c9e0198c8b395b652bf4093371cc8ce8a50eed494a5ef18e4';
test('a completed dashboard cannot override another prompt or an unreviewed task', () => {
  const c = {
    reason: 'verified-dashboard-before-follow-up',
    definition: def,
    source: digest(row),
    promptKey: digest(row.prompt_id),
  };
  assert.throws(() => applyResolvedChecks([row], [c]), /Invalid check/);
  assert.equal(
    resolvedCheck(
      { id: row.prompt_id, expect_mode: 'act_or_propose' },
      { contractVersion: 2 },
      { actions: [] },
      row,
      { checks: false },
      [],
    ),
    undefined,
  );
});
