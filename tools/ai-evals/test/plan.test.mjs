import assert from 'node:assert/strict';
import test from 'node:test';
import { syntheticCases } from '../synthetic.mjs';
import { digest } from '../files.mjs';
import { assignCases, makePlan, shardNumber } from '../plan.mjs';

test('assignment is independent of enumeration order, selection after resume, and parallelism', () => {
  const cases = syntheticCases();
  const assignment = assignCases(cases, 4);
  assert.deepEqual(
    [1, 2, 3, 4].map(
      (i) => assignment.filter((item) => item.shard === i).length,
    ),
    [16, 15, 15, 15],
  );
  assert.deepEqual(assignment, assignCases([...cases].reverse(), 4).reverse());
  assert.deepEqual(
    assignCases(cases, 1).map((item) => item.id),
    cases.map((item) => item.id),
  );
  const meta = {
    caseCount: 61,
    suiteSha: digest(cases),
    variant: 'baseline',
    maxAttempts: 183,
  };
  const plan = makePlan(meta, cases, 4, 3);
  assert.equal(plan.cases.length * plan.reps, 183);
  assert.throws(() => makePlan(meta, cases, 4, 4));
  assert.throws(() => makePlan(meta, cases.slice(1), 4, 3));
  assert.throws(() =>
    makePlan({ ...meta, variant: 'baseline/../v1' }, cases, 4, 1),
  );
});

test('rejects invalid shards and unsafe global IDs before starting work', () => {
  const cases = syntheticCases();
  for (const shards of [0, 62, NaN, 1.5])
    assert.throws(() => assignCases(cases, shards));
  for (const value of ['2/1', '0/4', '1/5', '1', '5/4', '-1/4'])
    assert.throws(() => shardNumber(value, 4));
  assert.equal(shardNumber('2/4', 4), 2);
  for (const ids of [['A', 'a'], ['a', 'a.txt'], ['..'], [''], ['a', 'a']])
    assert.throws(() =>
      assignCases(
        ids.map((id) => ({ id, prompt: 'fixture' })),
        1,
      ),
    );
});
