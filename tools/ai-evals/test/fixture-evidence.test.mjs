import assert from 'node:assert/strict';
import test from 'node:test';
import { blindActions } from '../blind-actions.mjs';
import { RunError } from '../files.mjs';
import { enrichActionFacts } from '../fixture-evidence.mjs';
import { actionFacts } from '../saved-context.mjs';

const first = '00000000-0000-0000-0000-000000000001';
const second = '00000000-0000-0000-0000-000000000002';

function pair(name, result, input = {}) {
  return [
    { role: 'tool_call', name, content: JSON.stringify(input) },
    {
      role: 'tool_result',
      name,
      content: JSON.stringify({ success: true, result }),
    },
  ];
}

function enrich(scored) {
  const actions = blindActions(scored);
  const base = actionFacts(scored, actions);
  const before = structuredClone(base);
  const after = enrichActionFacts(scored, actions, base);
  assert.deepEqual(base, before);
  return after;
}

test('count returned links separately from distinct targets without exporting file or message text', () => {
  const [facts] = enrich(
    pair('find_records', {
      records: [
        {
          id: first,
          assignee: { id: second, userEmail: 'not-for-judge' },
          noteTargets: [{ noteId: first }, { noteId: first }],
          taskTargets: [{ id: second }],
          attachments: [
            { file: [{ extension: '.PDF', uri: 'not-for-judge' }] },
            { name: 'not-for-judge.pdf' },
          ],
          calendarEventTargets: [],
          messageThreadTargets: [{ body: 'not-for-judge' }],
          customFields: [{ body: 'not-for-judge' }],
        },
      ],
      count: '10',
      hasNextPage: true,
    }),
  );
  assert.equal(facts.totalMatches, 10);
  assert.equal(facts.hasNextPage, true);
  assert.equal(facts.recordsReturned, 1);
  assert.deepEqual(facts.relationshipSample, [
    {
      row: 1,
      id: first,
      assigneeId: second,
      noteTargets: { returned: 2, distinctReturned: 1, noteIds: [first] },
      taskTargets: { returned: 1 },
      attachments: { returned: 2, byExtension: { pdf: 2 } },
      calendarEventTargets: { returned: 0 },
      messageThreadTargets: { returned: 1 },
    },
  ]);
  assert.doesNotMatch(JSON.stringify(facts), /not-for-judge/);
});

test('missing, spilled, failed, truncated and malformed results supply no new evidence', () => {
  const scored = [
    ...pair('find_records', {
      records: [{ people: null, attachments: [null] }],
    }),
    ...pair('find_records', { records: [{ people: [] }], spilled: true }),
    ...pair('find_records', { records: [{ people: [] }], truncated: true }),
    ...pair('ask_question', { status: 'pending', records: [{ people: [] }] }),
    ...pair('find_records', { records: [{ people: [] }], error: true }),
    ...pair('find_records', { records: [{ people: [] }] }).slice(0, 1),
  ];
  const actions = blindActions(scored);
  const base = actionFacts(scored, actions);
  assert.deepEqual(enrich(scored), base);
  assert.throws(
    () => enrichActionFacts(scored, actions.slice(1), base.slice(1)),
    RunError,
  );
  assert.throws(() => enrichActionFacts(scored, actions, []), RunError);
});

test('only sum explicit group counts and keep page totals separate', () => {
  const groups = [{ value: '2' }, { value: 3 }];
  const [good, dollars, truncated, empty, badPage] = enrich([
    ...pair('group_records', { aggregation: 'COUNT', groups }),
    ...pair('group_records', { aggregation: 'SUM', groups }),
    ...pair('group_records', { aggregation: 'COUNT', groups: [...groups, {}] }),
    ...pair('find_records', { records: [], count: '0', hasNextPage: false }),
    ...pair('find_records', { records: [], count: 0, hasNextPage: true }),
  ]);
  assert.equal(good.sumOfReturnedGroupCounts, 5);
  assert.equal(dollars.sumOfReturnedGroupCounts, undefined);
  assert.equal(truncated.sumOfReturnedGroupCounts, undefined);
  assert.equal(empty.totalMatches, 0);
  assert.equal(badPage.totalMatches, undefined);
});

test('compare explicit write IDs only when the operation reports actual returned targets', () => {
  const rows = [{ id: first }, { id: second }];
  const [mismatch, match, unknown] = enrich([
    ...pair('update_records', rows, { filter: { id: { in: [second] } } }),
    ...pair('delete_records', rows, {
      filter: { id: { in: [second, first] } },
    }),
    ...pair('update_records', rows, { filter: { companyId: { eq: first } } }),
  ]);
  assert.deepEqual(mismatch.writeIds, {
    requested: 1,
    returned: 2,
    matched: 1,
  });
  assert.deepEqual(match.writeIds, { requested: 2, returned: 2, matched: 2 });
  assert.equal(unknown.writeIds, undefined);
});

test('cap summaries and preserve nulls without implying absent relations are empty', () => {
  const records = Array.from({ length: 24 }, () => ({
    assigneeId: null,
    taskTargets: [],
  }));
  const [facts] = enrich(pair('find_records', { records }));
  assert.equal(facts.relationshipSample.length, 8);
  assert.equal(facts.relationshipSample[0].assigneeId, null);
  assert.ok(!('noteTargets' in facts.relationshipSample[0]));
  assert.equal(facts.rowsWithoutSummary, 16);
  assert.equal(facts.totalMatches, undefined);
});
test('bind returned workspace members to the role, excluding agents and credential metadata', () => {
  const [facts] = enrich(
    pair('list_roles', {
      roles: [
        {
          id: first,
          assignments: {
            workspaceMembers: [{ id: second, userEmail: 'not-for-judge' }],
            agents: [{ id: first }],
            apiKeys: [{ name: 'not-for-judge' }],
          },
        },
      ],
    }),
  );
  assert.deepEqual(facts.relationshipSample, [
    {
      row: 1,
      id: first,
      workspaceMembers: {
        returned: 1,
        distinctReturned: 1,
        memberIds: [second],
      },
    },
  ]);
  assert.doesNotMatch(JSON.stringify(facts), /not-for-judge/);
});
