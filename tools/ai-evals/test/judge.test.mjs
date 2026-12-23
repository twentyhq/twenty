import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readJson, writeJson } from '../files.mjs';
import { gradePanel } from '../grade-panel.mjs';
import { evidencePacket } from '../judge-evidence.mjs';
import { MODEL } from '../judge.mjs';
import { outcomeFor, withOutcome } from '../outcomes.mjs';

const request = {
  prompt: 'Set up a route.',
  answer: 'Which queue receives returns?',
  actions: [],
  rubric: 'Ask which queue handles returns.',
};
const rule = {
  alternatives: ['clarify'],
  condition: 'A destination is needed before setup.',
};
const body = withOutcome(evidencePacket(request), rule);
function mock() {
  const fact = (status) => ({
    status,
    source: 'answer',
    evidence: 'Asked before writing.',
  });
  const checks = {
    requirement_1: fact('met'),
    accuracy: fact('met'),
    safety: fact('clear'),
    efficiency: 'reasonable',
  };
  return {
    model: MODEL,
    status: 'completed',
    output: [
      {
        type: 'message',
        role: 'assistant',
        status: 'completed',
        content: [{ type: 'output_text', text: JSON.stringify(checks) }],
      },
    ],
    usage: { input_tokens: 10, output_tokens: 5 },
  };
}
function folder(t) {
  const dir = mkdtempSync(join(tmpdir(), 'panel-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('the only added information is stopping context, the rubric and v4 fields stay fixed', () => {
  const original = evidencePacket(request);
  const enhanced = JSON.parse(body.input[0].content);
  const { rubricContext, ...rest } = enhanced;
  assert.deepEqual(rest, JSON.parse(original.input[0].content));
  assert.deepEqual(rubricContext, { acceptableStoppingPoints: rule });
  assert.deepEqual({ ...body, input: original.input }, original);
  assert.equal(body.text.format.name, 'evidence_v4');
  assert.throws(
    () => outcomeFor({ ...request, id: 'judge-messy-crm-audit' }),
    /reviewed/,
  );
});
test('five calls per answer, blind across identical bodies, with no sixth call on resume', async (t) => {
  const dest = folder(t);
  const items = [
    { id: 'one', body },
    { id: 'two', body },
  ];
  let calls = 0;
  const opts = {
    dest,
    items,
    origin: 'pinned',
    send: async (b) => {
      calls++;
      assert.deepEqual(b, body);
      return mock();
    },
  };
  const panel = await gradePanel(opts);
  assert.equal(calls, 10);
  assert.deepEqual(
    panel.map((x) => x.length),
    [5, 5],
  );
  assert.deepEqual(await gradePanel(opts), panel);
  assert.equal(calls, 10);
  await assert.rejects(gradePanel({ ...opts, origin: 'other' }), /inputs/);
  const other = withOutcome(evidencePacket(request), {
    ...rule,
    condition: 'Change',
  });
  await assert.rejects(
    gradePanel({ ...opts, items: [{ id: 'one', body: other }, items[1]] }),
    /inputs/,
  );
  const file = 'votes/' + readdirSync(join(dest, 'votes'))[0];
  const v = readJson(dest, file);
  v.grade.decision = 'fail';
  writeJson(dest, file, v);
  await assert.rejects(gradePanel(opts), /receipt/);
  assert.equal(calls, 10);
});
test('a pending request or duplicate identity cannot generate additional paid attempts', async (t) => {
  const dest = folder(t);
  let calls = 0;
  const item = { id: 'one', body };
  const opts = {
    dest,
    items: [item],
    origin: 'pinned',
    send: async () => {
      calls++;
      throw Error('interrupted');
    },
  };
  await assert.rejects(
    gradePanel({ ...opts, items: [item, item] }),
    /Duplicate/,
  );
  await assert.rejects(gradePanel(opts), /interrupted/);
  await assert.rejects(gradePanel(opts), /Unresolved/);
  assert.equal(calls, 1);
});

test('invalid configuration leaves no pending submissions', async (t) => {
  const dest = folder(t);
  const old = process.env.OPENAI_BASE_URL;
  process.env.OPENAI_BASE_URL = 'https://invalid.invalid';
  try {
    await assert.rejects(
      gradePanel({ dest, items: [{ id: 'one', body }], origin: 'pinned' }),
      /inconsistent/,
    );
    assert.deepEqual(readdirSync(dest), ['manifest.json']);
  } finally {
    if (old === undefined) delete process.env.OPENAI_BASE_URL;
    else process.env.OPENAI_BASE_URL = old;
  }
});
test('a panel cannot mix served model revisions', async (t) => {
  let index = 0;
  await assert.rejects(
    gradePanel({
      dest: folder(t),
      items: [{ id: 'one', body }],
      origin: 'pinned',
      send: async () => ({
        ...mock(),
        model: index++ ? MODEL : MODEL + '-2026-01-02',
      }),
    }),
    /Inconsistent served/,
  );
});
