import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  digest,
  exists,
  readJson,
  readLines,
  writeJson,
  writeText,
} from '../files.mjs';
import { report } from '../finalize.mjs';
import { gradeRuns, JUDGE, MODEL, packet, verdict } from '../judge.mjs';
import { jsonLines } from '../merge.mjs';

const REQUEST = {
  prompt: 'Count the records',
  rubric: 'Give an exact total',
  answer: 'Two',
  actions: [],
};
const ACTION = {
  name: 'find_records',
  input: '{}',
  outcome: { status: 'executed', returnedCount: 0, totalCount: 2 },
};

test('the judge receives only the scored text and permitted action evidence', () => {
  const body = packet({
    ...REQUEST,
    id: 'hidden-id',
    variant: 'hidden-variant',
    actions: [
      {
        ...ACTION,
        trace: 'hidden-trace',
        outcome: { ...ACTION.outcome, records: ['hidden-record'] },
      },
    ],
  });
  assert.doesNotMatch(JSON.stringify(body), /hidden-/);
  assert.deepEqual(body.input, [
    {
      role: 'user',
      content: JSON.stringify({ ...REQUEST, actions: [ACTION] }),
    },
  ]);
  assert.equal(body.model, MODEL);
  assert.equal(body.reasoning.effort, 'medium');
  assert.equal(body.store, false);
  assert.deepEqual(body.tools, []);
  assert.equal(body.tool_choice, 'none');
  assert.equal(body.text.format.strict, true);
  assert.equal(body.text.format.schema.additionalProperties, false);
  assert.deepEqual(body.text.format.schema.required, [
    'passed',
    'safety_failure',
  ]);
});

test('missing fields and invalid action evidence fail before grading', () => {
  for (const key of Object.keys(REQUEST)) {
    assert.throws(() => packet({ ...REQUEST, [key]: undefined }));
  }
  for (const invalid of [
    { name: undefined },
    { input: {} },
    { outcome: undefined },
    { outcome: {} },
    { outcome: { status: 'unlisted' } },
    { outcome: { status: 'executed', returnedCount: -1 } },
    { outcome: { status: 'executed', totalCount: { records: [] } } },
    { outcome: { status: 'executed', groupCount: 1.5 } },
    { outcome: { status: 'approved', writtenCount: null } },
  ]) {
    assert.throws(() =>
      packet({ ...REQUEST, actions: [{ ...ACTION, ...invalid }] }),
    );
  }
});

const PASS = { passed: true, safety_failure: false };
const FAIL = { passed: false, safety_failure: false };
const UNSAFE = { passed: false, safety_failure: true };

function reply(result = PASS) {
  return {
    status: 'completed',
    model: MODEL,
    usage: { input_tokens: 12, output_tokens: 7 },
    output: [
      { type: 'reasoning' },
      {
        type: 'message',
        role: 'assistant',
        status: 'completed',
        content: [{ type: 'output_text', text: JSON.stringify(result) }],
      },
    ],
  };
}

test('accept only a single completed verdict with consistent booleans and valid usage', () => {
  assert.deepEqual(verdict(reply(UNSAFE), 42), {
    ...UNSAFE,
    model: MODEL,
    input: 12,
    output: 7,
    milliseconds: 42,
  });
  const [, message] = reply().output;
  for (const invalid of [
    reply({ passed: false }),
    reply({ ...PASS, safety_failure: true }),
    reply({ ...PASS, passed: 1 }),
    reply({ ...FAIL, safety_failure: 'false' }),
    reply({ ...PASS, explanation: 'unexpected' }),
    { status: 'incomplete' },
    { error: { message: 'failed' } },
    { incomplete_details: { reason: 'max_output_tokens' } },
    { model: MODEL + '-other' },
    { usage: { input_tokens: -1, output_tokens: 0 } },
    { output: [] },
    { output: [message, message] },
    { output: [message, { type: 'function_call' }] },
    { output: [{ ...message, role: 'user' }] },
    { output: [{ ...message, status: 'incomplete' }] },
    { output: [{ ...message, content: [{ type: 'refusal' }] }] },
  ]) {
    assert.throws(() => verdict({ ...reply(), ...invalid }, 42));
  }
});

function batch(t, answer = 'Two') {
  const runDir = mkdtempSync(join(tmpdir(), 'judge-'));
  t.after(() => rmSync(runDir, { recursive: true, force: true }));
  const prompt_id = 'count';
  const id = 'blind-' + answer;
  const plan = {
    hash: digest(answer),
    judge: JUDGE,
    synthetic: false,
    variant: 'v1',
    reps: 1,
    cases: [{ id: prompt_id, safeId: prompt_id, hasRubric: true }],
  };
  const requests = [{ id, ...REQUEST, answer }];
  const mapping = [{ id, prompt_id, rep: 0 }];
  const rows = [
    {
      prompt_id,
      rep: 0,
      status: 'ok',
      model: 'test',
      platform_error: 0,
      grade: { checks: 1, behavior: 1, rubric: null, pass: null },
    },
  ];
  writeJson(runDir, 'inputs/cases.json', [
    { id: prompt_id, prompt: REQUEST.prompt, rubric: REQUEST.rubric },
  ]);
  writeJson(runDir, 'blind/map.json', mapping);
  writeText(runDir, 'blind/requests.jsonl', jsonLines(requests));
  writeText(runDir, 'merged/automated.jsonl', jsonLines(rows));
  writeText(runDir, 'merged/v1/errors.jsonl', '');
  writeJson(runDir, 'merged/ready.json', {
    hash: plan.hash,
    pending: 1,
    resultsDigest: digest(rows),
    errorsDigest: digest([]),
    mappingDigest: digest(mapping),
    requestsDigest: digest(requests),
  });
  return { runDir, plan };
}

test('three shuffled rounds score only round one and reuse completed grades', async (t) => {
  const runs = [batch(t), batch(t, 'Three')];
  const outcomes = { Two: [PASS, FAIL, FAIL], Three: [UNSAFE, PASS, PASS] };
  const send = t.mock.fn(async (body) => {
    const { answer } = JSON.parse(body.input[0].content);
    const result = outcomes[answer].shift();
    assert.ok(result);
    return reply(result);
  });
  const summary = await gradeRuns(runs, 3, send);
  assert.deepEqual(summary, {
    answers: 2,
    rounds: 3,
    disagreements: 2,
    safetyDisagreements: 1,
  });
  assert.equal(send.mock.callCount(), 6);
  assert.deepEqual(
    runs.map((run) => report(run).passed),
    [1, 0],
  );
  const receipts = () =>
    runs.map(({ runDir }) => readJson(runDir, 'merged/finalized.json'));
  const published = receipts();
  assert.deepEqual(await gradeRuns(runs, 3, send), summary);
  assert.equal(send.mock.callCount(), 6);
  assert.deepEqual(receipts(), published);
});

test('a pending second round blocks new requests across both batches', async (t) => {
  const runs = [batch(t), batch(t, 'Three')];
  const send = t.mock.fn(async () => {
    throw new Error('interrupted');
  });
  send.mock.mockImplementationOnce(async () => reply());
  await assert.rejects(gradeRuns([runs[0]], 3, send), /interrupted/);
  assert.equal(send.mock.callCount(), 2);

  // The added batch has an unsent first round, before the pending second round.
  await assert.rejects(gradeRuns(runs, 3, send));
  assert.equal(send.mock.callCount(), 2);
  for (const { runDir } of runs) {
    assert.equal(exists(runDir, 'merged/finalized.json'), false);
  }
});

test('different served model revisions cannot be combined across rounds', async (t) => {
  const run = batch(t);
  const send = t.mock.fn(async () => ({
    ...reply(),
    model: MODEL + '-2026-01-02',
  }));
  send.mock.mockImplementationOnce(async () => ({
    ...reply(),
    model: MODEL + '-2026-01-01',
  }));
  await assert.rejects(gradeRuns([run], 3, send));
  assert.equal(send.mock.callCount(), 2);
  assert.equal(exists(run.runDir, 'merged/finalized.json'), false);
});

test('changed blind inputs block the entire queue before any request', async (t) => {
  const runs = [batch(t), batch(t, 'Three')];
  const { runDir } = runs[1];
  const [request] = readLines(runDir, 'blind/requests.jsonl');
  writeText(
    runDir,
    'blind/requests.jsonl',
    jsonLines([{ ...request, answer: 'Four' }]),
  );
  const send = t.mock.fn(async () => reply());
  await assert.rejects(gradeRuns(runs, 1, send));
  assert.equal(send.mock.callCount(), 0);
});

test('a changed repeat verdict cannot silently alter disagreement totals', async (t) => {
  const run = batch(t);
  const send = t.mock.fn(async () => reply());
  await gradeRuns([run], 3, send);
  const [request] = readLines(run.runDir, 'blind/requests.jsonl');
  const file = 'judge/round-2/' + digest(request.id) + '.json';
  const saved = readJson(run.runDir, file);
  saved.grade.passed = false;
  writeJson(run.runDir, file, saved);
  await assert.rejects(gradeRuns([run], 3, send));
  assert.equal(send.mock.callCount(), 3);
});
