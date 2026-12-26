import test from 'node:test';
import assert from 'node:assert/strict';
import {
  actionFacts,
  completionClock,
  savedContext,
} from '../saved-context.mjs';
import { blindActions } from '../blind-actions.mjs';
import { digest, writeText, writeJson, RunError } from '../files.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function pair(name, input, result) {
  return [
    { role: 'tool_call', name, content: JSON.stringify(input) },
    {
      role: 'tool_result',
      name,
      content: JSON.stringify({ success: true, result }),
    },
  ];
}
const writes = [
  ...pair('update_records', { objectName: 'widget' }, [
    { id: 'abc' },
    { id: 'xyz' },
  ]),
  ...pair(
    'attach_conversation_to_records',
    {
      records: [
        { objectName: 'widget', recordId: 'abc' },
        { objectName: 'widget', recordId: 'other' },
        { objectName: 'thing', recordId: 'xyz' },
      ],
    },
    {},
  ),
];
test('match actual changed IDs and object types rather than counting changes or trusting input', () => {
  const facts = actionFacts(writes, blindActions(writes));
  assert.equal(facts[0].distinctChangedTargets, 2);
  assert.equal(facts[1].linksToChanged, 1);
  assert.equal(facts[1].otherLinksToCheckAgainstSubject, 2);
  assert.throws(
    () => actionFacts(writes, blindActions(writes).reverse()),
    RunError,
  );
});
test('match links in either direction only for verified aliases and changed IDs', () => {
  const resolve = (name) => (name === 'companies' ? 'company' : name);
  const seq = [
    ...pair('update_records', { objectName: 'companies' }, [{ id: 'one' }]),
    ...pair('update_records', { objectName: 'company' }, [{ id: 'two' }]),
    ...pair(
      'attach_conversation_to_records',
      {
        records: [
          { objectName: 'company', recordId: 'one' },
          { objectName: 'companies', recordId: 'two' },
          { objectName: 'company', recordId: 'other' },
          { objectName: 'companys', recordId: 'one' },
        ],
      },
      {},
    ),
  ];
  const actions = blindActions(seq);
  assert.equal(actionFacts(seq, actions)[2].linksToChanged, 0);
  const facts = actionFacts(seq, actions, resolve);
  assert.equal(facts[2].linksToChanged, 2);
  assert.equal(facts[2].otherLinksToCheckAgainstSubject, 2);
  assert.deepEqual(actions, blindActions(seq));
});

test('resolve wrapped records only when the tool matches the action', () => {
  const seq = [
    ...pair(
      'update_records',
      { toolName: 'update_records', arguments: { objectName: 'people' } },
      [{ id: 'one' }],
    ),
    ...pair(
      'update_records',
      { toolName: 'find_records', arguments: { objectName: 'people' } },
      [{ id: 'two' }],
    ),
    ...pair(
      'attach_conversation_to_records',
      {
        toolName: 'attach_conversation_to_records',
        arguments: {
          records: [
            { objectName: 'person', recordId: 'one' },
            { objectName: 'person', recordId: 'two' },
          ],
        },
      },
      {},
    ),
  ];
  const facts = actionFacts(seq, blindActions(seq), (name) =>
    name === 'people' ? 'person' : name,
  );
  assert.equal(facts[2].linksToChanged, 1);
  assert.equal(facts[2].otherLinksToCheckAgainstSubject, 1);
});

test('compact read evidence preserves dates and explicit empty runs, not unrelated fields or truncated values', () => {
  const seq = [
    ...pair(
      'find_records',
      {},
      {
        records: [
          {
            id: 'a',
            contactId: 'abc',
            receivedAt: '2026-04-04',
            secret: 'reject-me',
          },
        ],
      },
    ),
    ...pair('list_workflow_runs', {}, { runs: [] }),
    ...pair(
      'find_records',
      {},
      { truncated: true, records: [{ name: 'reject-me' }] },
    ),
  ];
  const facts = actionFacts(seq, blindActions(seq));
  assert.equal(facts[0].excerpt.records[0].receivedAt, '2026-04-04');
  assert.equal(facts[1].runsReturned, 0);
  assert.equal(facts[2], null);
  assert.doesNotMatch(JSON.stringify(facts), /reject-me/);
});
test('bind only the scored turn to the original trace and fail closed on tampering', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'toy-context-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const scored = [
    ...pair('update_records', { objectName: 'widgets' }, [{ id: 'abc' }]),
    ...pair(
      'attach_conversation_to_records',
      { records: [{ objectName: 'widget', recordId: 'abc' }] },
      {},
    ),
  ];
  const trace = [
    ...pair('find_records', {}, { name: 'reject-me' }),
    { role: 'user', content: 'request' },
    ...scored,
    { role: 'assistant', content: 'Done' },
  ];
  const rows = [{ prompt_id: 'q', rep: 0 }];
  const mapping = [{ id: 'key', ...rows[0] }];
  writeJson(dir, 'plan.json', {
    hash: 'plan',
    variant: 'v1',
    shards: 1,
    cases: [{ safeId: 'q', shard: 1 }],
  });
  writeJson(dir, 'blind/map.json', mapping);
  writeText(dir, 'merged/automated.jsonl', JSON.stringify(rows[0]));
  writeJson(dir, 'merged/ready.json', {
    hash: 'plan',
    mappingDigest: digest(mapping),
    resultsDigest: digest(rows),
    evidenceDigest: digest([[1, digest([digest(['q', 0, trace, null])])]]),
  });
  const file = 'merged/v1/traces/q_rep0.json';
  writeJson(dir, file, trace);
  const entry = {
    id: 'key',
    promptKey: digest('q'),
    bodies: {
      current: {
        input: [
          {
            content: JSON.stringify({
              answer: 'Done',
              actions: blindActions(scored),
            }),
          },
        ],
      },
    },
  };
  const resolve = (name) => (name === 'widgets' ? 'widget' : name);
  const context = savedContext(dir, entry, undefined, undefined, resolve);
  assert.equal(context.actions[1].linksToChanged, 1);
  assert.doesNotMatch(JSON.stringify(context), /reject-me/);
  writeJson(dir, file, trace.slice(1));
  assert.throws(() => savedContext(dir, entry), RunError);
});

test('only use verified run-wide dates and never infer today across midnight', async (t) => {
  const { recordedClock } = await import('../saved-context.mjs');
  const folder = mkdtempSync(join(tmpdir(), 'example-clock-'));
  const old = process.env.ASK_AI_SAVED_CLOCKS;
  t.after(() => {
    if (old) process.env.ASK_AI_SAVED_CLOCKS = old;
    else delete process.env.ASK_AI_SAVED_CLOCKS;
    rmSync(folder, { recursive: true, force: true });
  });
  process.env.ASK_AI_SAVED_CLOCKS = folder;
  const startMs = Date.UTC(2025, 0, 1, 23, 59);
  writeJson(folder, 'clocks.json', {
    a: { startMs, endMs: startMs + 2000, timeZone: 'UTC' },
    b: { startMs, endMs: startMs + 120000, timeZone: 'UTC' },
  });
  assert.deepEqual(recordedClock('a'), { date: '2025-01-01', timeZone: 'UTC' });
  assert.equal(recordedClock('b'), null);
  assert.throws(() => recordedClock('absent'), RunError);
});

test('read explicit zero from structured workflow summaries, never infer it on missing evidence', () => {
  const seq = [
    'Found 0 workflow runs',
    '0 workflow runs returned of 9',
    'No response',
  ].flatMap((message) => [
    { role: 'tool_call', name: 'list_workflow_runs', content: '{}' },
    {
      role: 'tool_result',
      name: 'list_workflow_runs',
      content: JSON.stringify({ success: true, message }),
    },
  ]);
  const rows = actionFacts(seq, blindActions(seq));
  assert.equal(rows[0].runsReturned, 0);
  assert.equal(rows[1], null);
  assert.equal(rows[2], null);
});

test('use the recorded attempt date if its shard spans midnight', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'date-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const midnight = Date.UTC(2026, 0, 2);
  const startMs = midnight - 1500,
    endMs = midnight + 1500;
  writeJson(root, 'shards/1/clock.json', { startMs, endMs });
  assert.deepEqual(
    completionClock(root, 1, { attemptClock: { startMs: midnight, endMs } }),
    { timeZone: 'UTC', date: '2026-01-02' },
  );
  assert.throws(() => completionClock(root, 1, {}), RunError);
  assert.throws(
    () =>
      completionClock(root, 1, {
        attemptClock: { startMs: midnight, endMs: endMs + 1 },
      }),
    RunError,
  );
});
