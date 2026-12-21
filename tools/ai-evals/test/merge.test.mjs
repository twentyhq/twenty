import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  digest,
  exists,
  readJson,
  readLines,
  readText,
  writeJson,
  writeText,
} from '../files.mjs';
import { jsonLines, merge } from '../merge.mjs';

function fixture(t) {
  const runDir = mkdtempSync(join(tmpdir(), 'merge-'));
  t.after(() => rmSync(runDir, { recursive: true, force: true }));
  const cases = ['secret-a', 'secret-b', 'secret-c'].map((id, index) => ({
    id,
    safeId: id,
    shard: (index % 2) + 1,
    hasRubric: index !== 2,
  }));
  const plan = {
    hash: 'synthetic',
    variant: 'baseline',
    reps: 2,
    shards: 2,
    model: 'fake',
    cases,
  };
  const suite = cases.map(({ id, hasRubric }) => ({
    id,
    prompt: 'count',
    ...(hasRubric && { rubric: 'one' }),
  }));
  writeJson(runDir, 'inputs/cases.json', suite);
  const evidence = [[], []];
  const rows = cases.flatMap(({ id, hasRubric }) =>
    [0, 1].map((rep) => {
      const failed = id === 'secret-b';
      const shard = cases.find((entry) => entry.id === id).shard;
      const dir = 'shards/' + shard + '/baseline';
      const trace = [
        { role: 'user', content: 'secret-prior' },
        { role: 'tool_call', name: 'secret-setup', content: '{}' },
        { role: 'tool_result', content: '{"success":true}' },
        { role: 'assistant', content: 'secret-setup' },
        { role: 'user', content: 'count' },
        { role: 'assistant', content: '', thinking: 'secret-thought' },
        { role: 'tool_call', name: 'increment', content: '{}' },
        { role: 'tool_result', content: 'secret-result' },
        { role: 'assistant', content: '1' },
      ];
      evidence[shard - 1].push(
        digest([id, rep, trace, rep === 0 ? '1' : null]),
      );
      writeJson(runDir, dir + '/traces/' + id + '_rep' + rep + '.json', trace);
      writeText(runDir, dir + '/ref/' + id, '1');
      return {
        prompt_id: id,
        rep,
        model: failed ? null : plan.model,
        status: 'ok',
        platform_error: Number(failed),
        grade: {
          checks: 1,
          behavior: Number(!failed),
          rubric: failed ? 0 : null,
          pass: failed ? 0 : hasRubric ? null : 1,
        },
      };
    }),
  );
  const error = {
    prompt_id: 'secret-a',
    rep: 0,
    attempt_id: 'retry',
    error: 'secret-error',
  };
  const shardRows = [rows.slice(4).concat(rows.slice(0, 2)), rows.slice(2, 4)];
  function publish(shard, results, errors = []) {
    const dir = 'shards/' + shard;
    writeText(runDir, dir + '/baseline/results.jsonl', jsonLines(results));
    writeText(runDir, dir + '/baseline/errors.jsonl', jsonLines(errors));
    writeJson(runDir, dir + '/complete.json', {
      hash: plan.hash,
      shard,
      evidenceDigest: digest(evidence[shard - 1]),
      resultsDigest: digest(results),
      errorsDigest: digest(errors),
    });
  }
  publish(1, shardRows[0], [error, error]);
  publish(2, shardRows[1]);
  return { runDir, plan, rows, shardRows, publish, error };
}

test('reassembles source order, deduplicates retries, shuffles blind requests and preserves references', async (t) => {
  const setup = fixture(t);
  const { runDir, rows, error } = setup;
  assert.equal((await merge(setup)).pending, 2);
  assert.deepEqual(readLines(runDir, 'merged/baseline/results.jsonl'), rows);
  assert.deepEqual(readLines(runDir, 'merged/baseline/errors.jsonl'), [error]);
  assert.equal(readText(runDir, 'merged/baseline/ref/secret-a'), '1');
  const requests = readLines(runDir, 'blind/requests.jsonl');
  assert.equal(new Set(requests.map(({ id }) => id)).size, 2);
  assert.doesNotMatch(JSON.stringify(requests), /secret-/);
  for (const { id, ...request } of requests) {
    assert.ok(id);
    assert.deepEqual(request, {
      prompt: 'count',
      rubric: 'one',
      answer: '1',
      actions: [
        { name: 'increment', input: '{}', outcome: { status: 'unknown' } },
      ],
    });
  }
  await merge(setup);
  assert.deepEqual(readLines(runDir, 'blind/requests.jsonl'), requests);
});

test('rejects duplicate plus missing keys even when row counts match', async (t) => {
  const setup = fixture(t);
  const [first, second] = setup.shardRows[1];
  setup.publish(2, [second, second]);
  await assert.rejects(merge(setup), /repair/);
  const { issues } = readJson(setup.runDir, 'repair.json');
  assert.ok(issues.some((issue) => issue.problem === 'duplicate result'));
  assert.ok(
    issues.some(
      (issue) => issue.problem === 'missing result' && issue.rep === first.rep,
    ),
  );
});

for (const [description, breakBundle] of Object.entries({
  'missing shard': ({ runDir }) =>
    rmSync(join(runDir, 'shards/1'), { recursive: true }),
  'altered trace': ({ runDir }) =>
    writeJson(runDir, 'shards/1/baseline/traces/secret-a_rep1.json', [
      { role: 'user' },
    ]),
  'altered reference': ({ runDir }) =>
    writeText(runDir, 'shards/1/baseline/ref/secret-c', '2'),
  'missing reference': ({ runDir }) =>
    rmSync(join(runDir, 'shards/1/baseline/ref/secret-c')),
  'trace link': ({ runDir }) => {
    const path = join(runDir, 'shards/1/baseline/traces/secret-a_rep0.json');
    rmSync(path);
    symlinkSync(join(runDir, 'inputs/cases.json'), path);
  },
  'wrong manifest': ({ plan }) => {
    plan.hash = 'another';
  },
  'wrong model': ({ plan }) => {
    plan.model = 'another';
  },
  'tampered rows': ({ runDir }) =>
    writeText(runDir, 'shards/1/baseline/results.jsonl', ''),
  'wrong owner': ({ rows, publish }) => publish(2, [rows[1], rows[3]]),
  'conflicting attempt': ({ shardRows, publish, error }) =>
    publish(1, shardRows[0], [error, { ...error, error: 'different' }]),
  'regraded failed turn': ({ shardRows, publish }) => {
    shardRows[1][0].grade.pass = 1;
    publish(2, shardRows[1]);
  },
})) {
  test('refuses incomplete or mixed runs: ' + description, async (t) => {
    const setup = fixture(t);
    breakBundle(setup);
    await assert.rejects(merge(setup), /repair/);
    assert.equal(exists(setup.runDir, 'merged/ready.json'), false);
  });
}
