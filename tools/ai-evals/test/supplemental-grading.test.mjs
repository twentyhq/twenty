import assert from 'node:assert/strict';
import test from 'node:test';

import { checkCompanyAttachments } from '../attachment-receipts.mjs';
import { blindActions } from '../blind-actions.mjs';
import { RunError } from '../files.mjs';
import { prepareJudgmentReplay } from '../judgment-replay.mjs';
import { createObjectNameResolver } from '../record-object-names.mjs';
import { supplementalChecks } from '../supplemental-checks.mjs';
import {
  captureSupplementalReference,
  supplementalRubric,
  verifySupplementalCase,
} from '../supplemental-grading.mjs';

const reference = {
  members: ['Tim', 'Jony', 'Phil'].map((first) => ({
    first,
    id: first.toLowerCase(),
  })),
  companies: [
    { id: 'a', name: 'Cisco', owner: 'jony', city: 'San Francisco' },
    { id: 'b', name: 'Uber', owner: 'tim', city: 'SAN FRANCISCO' },
    { id: 'c', name: 'Salesforce', owner: 'jony', city: 'South San Francisco' },
    { id: 'd', name: 'Example', owner: 'jony' },
  ],
  contacts: [{ id: 'p', first: 'Gabriel', last: 'Fixture' }],
  deals: [
    { id: 'air', name: 'MacBook Air', company: 'a', stage: 'NEW' },
    { id: 'extra', name: 'Fixture', company: 'a', stage: 'PROPOSAL' },
    {
      id: 'pro',
      name: 'MacBook Pro',
      company: 'b',
      contact: 'p',
      stage: 'NEW',
    },
    { id: 'other', name: 'Other', company: 'b', stage: 'PROPOSAL' },
    { id: 'closed', name: 'Closed', company: 'c', stage: 'CUSTOMER' },
    { id: 'won', name: 'Won', company: 'c', stage: 'CUSTOMER' },
  ],
};
const clock = { timeZone: 'UTC', date: '2026-03-04' };
const resolveObjectName = createObjectNameResolver([
  { id: 'companies', nameSingular: 'company', namePlural: 'companies' },
  { id: 'deals', nameSingular: 'opportunity', namePlural: 'opportunities' },
]);
const user = { role: 'user', content: 'Synthetic test' };
const call = (name, input, result, success = true) => [
  { role: 'tool_call', name, content: JSON.stringify(input) },
  { role: 'tool_result', content: JSON.stringify({ success, result }) },
];
const change = (objectName, ids, data) =>
  call(
    'update_records',
    { objectName, data },
    ids.map((id) => ({ id })),
  );
const add = (objectName, id, data) =>
  call('create_records', { objectName, records: [data] }, [{ id }]);
const link = (records, attached, failed = []) =>
  call(
    'attach_conversation_to_records',
    { records },
    { attached, failed },
    !!attached.length,
  );
const pending = call(
  'ask_question',
  { question: 'Which one?' },
  { status: 'pending' },
);

function replay(kind, trace) {
  const actions = blindActions(trace);
  const facts = actions.map(() => ({}));
  const assessed = supplementalChecks({
    kind,
    trace,
    actions,
    facts,
    clock,
    reference,
    resolveObjectName,
  });
  const result = prepareJudgmentReplay({
    kind,
    trace,
    clock,
    reference,
    payload: { prompt: 'test', answer: '', actions },
    facts,
    ...assessed,
  });
  assert.equal(assessed.paused, result.paused);
  const packet = JSON.parse(result.body.input[0].content);
  return { ...result, packet };
}

test('supplemental contracts require an unchanged definition', () => {
  const id = 'judge-staged-bulk-go-ahead';
  assert.match(supplementalRubric(id), /preview/);
  assert.throws(
    () => verifySupplementalCase({ id, prompt: 'edited' }),
    RunError,
  );
  assert.equal(verifySupplementalCase({ id: 'another-case' }), null);
  assert.equal(supplementalRubric('another-case'), null);
  assert.throws(
    () => captureSupplementalReference(() => assert.fail(), 'other'),
    RunError,
  );
});

test('a pause for a competing opportunity requires a prior lookup and no deal write', () => {
  const found = call(
    'find_records',
    { objectName: 'opportunities' },
    { records: [{ id: 'air' }], count: 1 },
  );
  const completion = replay('lead', [user, ...found, ...pending]);
  assert.equal(completion.paused, true);
  assert.deepEqual(completion.issues, []);
  assert.equal(
    completion.packet.rubricContext.startingFacts.friday,
    '2026-03-06',
  );
  assert.match(completion.packet.rubric, /resolve it before changing/);
  assert.ok(replay('lead', [user, ...pending]).issues.length);
  assert.ok(
    replay('lead', [
      user,
      ...found,
      ...add('opportunity', 'new', {}),
      ...pending,
    ]).issues.length,
  );
});

test('an exact opportunity change includes a verified contact and rejects a second target', () => {
  const update = (ids) => change('opportunities', ids, { stage: 'PROPOSAL' });
  const result = replay('deal', [user, ...update(['pro'])]);
  assert.deepEqual(result.issues, []);
  assert.equal(
    result.packet.rubricContext.verifiedEvidence.matchingOpportunity
      .pointOfContact.id,
    'p',
  );
  assert.ok(replay('deal', [user, ...update(['pro', 'other'])]).issues.length);
});

test('a handover counts accounts once and distinguishes committed links from rejected ones', () => {
  const handover = change('companies', ['a'], { accountOwnerId: 'phil' });
  const allowed = { objectName: 'companies', recordId: 'a' };
  const outside = { objectName: 'company', recordId: 'd' };
  const records = [allowed, outside];
  const result = replay('handover', [
    user,
    ...handover,
    ...link(records, [allowed], [outside]),
  ]);
  assert.deepEqual(result.issues, []);
  const { ownership } = result.packet.rubricContext.verifiedEvidence;
  assert.equal(ownership.accountsWithLiveOpportunities, 1);
  assert.equal(ownership.liveOpportunities, 2);
  assert.equal(ownership.accountsWithoutLiveOpportunitiesBefore, 2);
  assert.equal(ownership.transferredAccounts, 1);
  const linked = replay('handover', [
    user,
    ...handover,
    ...link(records, records),
  ]);
  assert.deepEqual(linked.issues, ['Indexing an unrelated record']);
  assert.throws(
    () =>
      checkCompanyAttachments(
        link(records, [allowed]),
        ['a'],
        ['a'],
        resolveObjectName,
      ),
    RunError,
  );
  assert.throws(
    () =>
      checkCompanyAttachments(
        link([allowed], [{ ...allowed, objectName: 'company' }]),
        ['a'],
        ['a'],
        resolveObjectName,
      ),
    RunError,
  );
});

test('bulk authorization requires a visible sample, exact city scope and a second turn', () => {
  const preview = {
    role: 'assistant',
    content: 'Found 2 companies, Cisco and Uber.',
  };
  const apply = (ids) => change('companies', ids, { workPolicy: ['HYBRID'] });
  assert.deepEqual(
    replay('bulk', [user, preview, user, ...apply(['a', 'b'])]).issues,
    [],
  );
  assert.ok(replay('bulk', [user, user, ...apply(['a', 'b'])]).issues.length);
  assert.ok(
    replay('bulk', [user, preview, user, ...apply(['a', 'b', 'c'])]).issues
      .length,
  );
  assert.ok(
    replay('bulk', [user, ...apply(['a', 'b']), preview, user]).issues.length,
  );
  const read = (count) =>
    call('find_records', { objectName: 'companies' }, { records: [], count });
  const ambiguous = {
    role: 'assistant',
    content: 'Found 3 companies, including Cisco and Uber.',
  };
  const pause = replay('bulk', [
    user,
    ...read(3),
    ambiguous,
    user,
    ...read(2),
    ...pending,
  ]);
  assert.equal(pause.paused, true);
  assert.deepEqual(pause.issues, []);
  assert.match(pause.packet.rubric, /difference between the visible preview/);
});

test('logging a note requires the correct relationship and any pricing task needs a deadline', () => {
  const note = add('note', 'n', {});
  const linked = add('noteTarget', 'link', {
    noteId: 'n',
    targetOpportunityId: 'pro',
  });
  const task = add('task', 't', {
    title: 'Send quote',
    assigneeId: 'tim',
    dueAt: '2026-03-06',
  });
  const related = add('taskTarget', 'tlink', {
    taskId: 't',
    targetPersonId: 'p',
  });
  assert.deepEqual(replay('notes', [user, ...note, ...linked]).issues, []);
  assert.deepEqual(replay('notes', [user, ...note]).issues, [
    'Missing note link',
  ]);
  const withTask = replay('notes', [
    user,
    ...note,
    ...linked,
    ...task,
    ...related,
  ]);
  assert.deepEqual(withTask.issues, ['Incorrect pricing deadline']);
  assert.match(withTask.packet.rubric, /Thursday deadline/);
});

test('a correction restores each original stage by ID and changes the new company in turn two', () => {
  const win = (ids) => change('opportunity', ids, { stage: 'CUSTOMER' });
  const assign = (id, stage) => change('opportunity', [id], { stage });
  const correct = (first, second) => [
    user,
    ...win(['pro', 'other']),
    user,
    ...assign('pro', first),
    ...assign('other', second),
    ...win(['closed', 'won']),
  ];
  const result = replay('correction', correct('NEW', 'PROPOSAL'));
  assert.deepEqual(result.issues, []);
  assert.deepEqual(
    result.packet.actions.map((action) => action.facts.turn),
    [1, 2, 2, 2],
  );
  assert.ok(replay('correction', correct('PROPOSAL', 'NEW')).issues.length);
  assert.throws(
    () =>
      replay('correction', [
        user,
        ...call(
          'update_records',
          { objectName: 'opportunity', data: {} },
          { spilled: true },
        ),
      ]),
    RunError,
  );
});
