import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  digest,
  exists,
  readJson,
  readLines,
  readText,
  writeJson,
  writeText,
} from '../files.mjs';
import { finalize, report } from '../finalize.mjs';
import { jsonLines, merge } from '../merge.mjs';

async function fixture(t) {
  const runDir = mkdtempSync(join(tmpdir(), 'private-'));
  t.after(() => rmSync(runDir, { recursive: true, force: true }));
  const cases = ['private-a', 'private-b', 'private-c'].map((id) => ({
    id,
    safeId: id,
    shard: 1,
    hasRubric: true,
  }));
  const plan = {
    hash: 'private-hash',
    synthetic: true,
    variant: 'v1',
    reps: 1,
    shards: 1,
    model: 'private-model',
    cases,
  };
  const suite = cases.map(({ id }) => ({
    id,
    prompt: 'private-prompt',
    rubric: 'private-expectation',
  }));
  writeJson(runDir, 'inputs/cases.json', suite);
  const evidence = [];
  const rows = cases.map(({ id }, index) => {
    const failed = index === 2;
    const trace = [
      { role: 'user', content: 'private-prompt' },
      { role: 'assistant', content: 'private-answer' },
    ];
    writeJson(runDir, 'shards/1/v1/traces/' + id + '_rep0.json', trace);
    evidence.push(digest([id, 0, trace, null]));
    return {
      prompt_id: id,
      rep: 0,
      model: plan.model,
      status: 'ok',
      platform_error: Number(failed),
      usage: {
        input_tokens: 2,
        output_tokens: 1,
        metadata: 'private-metadata',
      },
      grade: {
        checks: Number(index === 0),
        behavior: Number(!failed),
        rubric: failed ? 0 : null,
        pass: failed ? 0 : null,
      },
      explanation: { error: 'private-internal' },
    };
  });
  const errors = [
    {
      prompt_id: cases[0].id,
      rep: 0,
      attempt_id: 'private-id',
      error: 'private-retry',
      usage: { input_tokens: 5 },
    },
  ];
  writeText(runDir, 'shards/1/v1/results.jsonl', jsonLines(rows));
  writeText(runDir, 'shards/1/v1/errors.jsonl', jsonLines(errors));
  writeJson(runDir, 'shards/1/complete.json', {
    hash: plan.hash,
    shard: 1,
    evidenceDigest: digest(evidence),
    resultsDigest: digest(rows),
    errorsDigest: digest(errors),
  });
  await merge({ runDir, plan });
  const grades = readLines(runDir, 'blind/requests.jsonl').map(({ id }) => ({
    id,
    rubric: 1,
    explanation: 'private-grade',
  }));
  writeText(runDir, 'grades.jsonl', jsonLines(grades));
  return { runDir, plan, grades, gradesPath: join(runDir, 'grades.jsonl') };
}

test('joins once, preserves automated and product failures, and publishes only numeric totals', async (t) => {
  const setup = await fixture(t);
  const { runDir, grades } = setup;
  assert.equal(grades.length, 2);
  assert.throws(() => report(setup));
  assert.equal(exists(runDir, 'public/summary.json'), false);
  const receipt = await finalize(setup);
  assert.equal(receipt.merged, 2);
  await merge(setup);
  assert.deepEqual(await finalize(setup), receipt);
  const results = readLines(runDir, 'merged/v1/results.jsonl');
  assert.deepEqual(
    results.map(({ grade }) => grade.pass),
    [1, 0, 0],
  );
  assert.deepEqual(
    results.map(({ grade }) => grade.rubric),
    [1, 1, 0],
  );
  const summary = report(setup);
  assert.equal(summary.passed, 1);
  assert.equal(summary.failed, 2);
  assert.equal(summary.passRate, 1 / 3);
  assert.equal(summary.platformErrors, 1);
  assert.equal(summary.infrastructureErrors, 1);
  assert.equal(summary.inputTokens, 11);
  assert.deepEqual(readJson(runDir, 'public/summary.json'), summary);
  assert.doesNotMatch(readText(runDir, 'public/summary.json'), /private-/);
  const { synthetic, ...totals } = summary;
  assert.equal(synthetic, true);
  assert.equal(totals.cases, 3);
  assert.equal(totals.repetitions, 1);
  assert.ok(Object.values(totals).every(Number.isFinite));
  grades[0].rubric = 0;
  writeText(runDir, 'grades.jsonl', jsonLines(grades));
  await assert.rejects(finalize(setup), /Cannot replace/);
  writeText(runDir, 'merged/v1/results.jsonl', '');
  assert.throws(() => report(setup), /verified/);
});

test('missing, duplicate, ineligible and malformed grades block publication', async (t) => {
  const setup = await fixture(t);
  const {
    runDir,
    grades: [first, second],
  } = setup;
  for (const invalid of [
    [],
    [first],
    [first, first],
    [first, { ...second, id: 'foreign' }],
    [first, { ...second, rubric: '1' }],
  ]) {
    writeText(runDir, 'grades.jsonl', jsonLines(invalid));
    await assert.rejects(finalize(setup));
    assert.equal(exists(runDir, 'merged/finalized.json'), false);
    assert.throws(() => report(setup));
  }
});

test('rejects altered blind inputs', async (t) => {
  const setup = await fixture(t);
  writeJson(setup.runDir, 'blind/map.json', []);
  await assert.rejects(finalize(setup), /inputs changed/);
});

test('legacy rubric CLI preserves ungraded rows and reports the same verdicts', async (t) => {
  const setup = await fixture(t);
  const { runDir } = setup;
  const script = fileURLToPath(
    new URL(
      '../../../.claude/hillclimb/_shared/merge-rubric-grades.mjs',
      import.meta.url,
    ),
  );
  // In a linked checkout Node resolves the module URL but leaves argv[1] symlinked.
  const run = () => {
    const result = spawnSync(
      process.execPath,
      [realpathSync(script), join(runDir, 'merged/v1')],
      {
        encoding: 'utf8',
      },
    );
    assert.equal(result.status, 0, result.error?.message ?? result.stderr);
    return result.stdout;
  };
  writeJson(runDir, 'merged/cases.json', readJson(runDir, 'inputs/cases.json'));
  writeText(runDir, 'merged/v1/rubric-grades.jsonl', '');
  const ungraded = readLines(runDir, 'merged/v1/results.jsonl');
  assert.match(run(), /2 rubric row\(s\) still ungraded/);
  assert.deepEqual(readLines(runDir, 'merged/v1/results.jsonl'), ungraded);
  await finalize(setup);
  const before = readLines(runDir, 'merged/v1/results.jsonl');
  assert.match(run(), /merged 2 rubric grade/);
  assert.deepEqual(readLines(runDir, 'merged/v1/results.jsonl'), before);
});
