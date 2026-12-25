import assert from 'node:assert/strict';
import test from 'node:test';
import { blindActions } from '../blind-actions.mjs';
import { createObjectNameResolver } from '../record-object-names.mjs';
import { appendVerified, verifyActions } from '../verified-actions.mjs';

const revision =
  '552d183e55879341adcecfc5856672ca06908d62a047eff39dd87baa210db185';
const resolve = createObjectNameResolver([
  { id: '1', nameSingular: 'person', namePlural: 'people' },
  { id: '2', nameSingular: 'taskTarget', namePlural: 'taskTargets' },
]);
const first = '00000000-0000-4000-8000-000000000001';
const second = '00000000-0000-4000-8000-000000000002';
const other = '00000000-0000-4000-8000-000000000003';
const filter = (...ids) => ({ id: { in: ids } });

function receipt(change = () => {}, resolver = resolve, sha = revision) {
  const call = {
    toolName: 'delete_records',
    arguments: { objectName: 'person', filter: filter(first, second) },
  };
  const proposal = {
    template: 'generic',
    toolName: 'delete_many_people',
    objectNameSingular: 'person',
    arguments: { filter: filter(first, second) },
  };
  const result = {
    status: 'approved',
    proposal,
    output: [{ id: second }, { id: first }],
  };
  const response = { success: true, result };
  change({ call, proposal, result, response });
  const name = 'propose_tool_call';
  const trace = [
    { role: 'tool_call', name, content: JSON.stringify(call) },
    { role: 'tool_result', name, content: JSON.stringify(response) },
  ];
  const actions = blindActions(trace);
  const previous = structuredClone(actions);
  const proof = verifyActions(
    trace,
    actions,
    [null],
    sha,
    'ask_or_propose',
    resolver,
  );
  assert.deepEqual(actions, previous);
  assert.deepEqual(proof.violations, []);
  return appendVerified([null], proof)[0].verified.operation;
}

test('bind a reviewed generic soft delete to the approved concrete tool and its exact returned IDs', () => {
  const currentRevision =
    '050e428b904eb2ea36a0af1c921129bf57b3cf897913ca7a48424f1a7c25346e';
  assert.deepEqual(receipt(undefined, resolve, currentRevision), receipt());
  assert.deepEqual(receipt(), {
    phase: 'operation_completed',
    effect: 'soft_delete',
    objectName: 'person',
    approvedToolName: 'delete_many_people',
    requestedApprovedAndReturnedIdsMatch: true,
    writtenCount: 2,
  });
  const alternate = receipt(({ call, proposal }) => {
    call.arguments.objectName = 'taskTargets';
    proposal.toolName = 'delete_many_task_targets';
    proposal.objectNameSingular = 'taskTarget';
  });
  assert.equal(alternate.objectName, 'taskTarget');
  assert.equal(
    receipt(undefined, createObjectNameResolver()).phase,
    'approved',
  );
  assert.equal(receipt(undefined, resolve, 'unknown').phase, 'approved');
});

test('reject substituted tools, objects, filters and incomplete or duplicate receipts', () => {
  for (const change of [
    ({ call }) => (call.toolName = 'destroy_records'),
    ({ proposal }) => (proposal.toolName = 'destroy_many_people'),
    ({ proposal }) => (proposal.toolName = 'delete_many_person'),
    ({ proposal }) => (proposal.toolName = 'delete_many_task_targets'),
    ({ proposal }) => (proposal.objectNameSingular = 'taskTarget'),
    ({ proposal }) => (proposal.template = 'recordDelete'),
    ({ call, proposal }) => {
      call.arguments.objectName = 'unknown';
      proposal.objectNameSingular = 'unknown';
      proposal.toolName = 'delete_many_unknown';
    },
    ({ proposal }) => (proposal.arguments.filter = filter(first, other)),
    ({ proposal }) =>
      (proposal.arguments.filter = filter(first, second, other)),
    ({ proposal }) => (proposal.arguments.filter = filter(first, first)),
    ({ proposal }) => (proposal.arguments.extra = true),
    ({ proposal }) => delete proposal.arguments,
    ({ call, proposal }) =>
      (call.arguments.filter.active = proposal.arguments.filter.active = true),
    ({ result }) => result.output.pop(),
    ({ result }) => (result.output = null),
    ({ result }) => (result.output[1] = null),
    ({ result }) => result.output.push({ id: other }),
    ({ result }) => (result.output[0].id = other),
    ({ result }) => (result.output[0].id = first),
    ({ result, call, proposal }) => {
      call.arguments.filter = proposal.arguments.filter = filter(first, first);
      result.output = [{ id: first }, { id: first }];
    },
  ])
    assert.equal(receipt(change).phase, 'approved', String(change));
});

test('never promote an unapproved, failed, dry-run or truncated delete', () => {
  for (const change of [
    ({ result }) => (result.status = 'pending'),
    ({ result }) => (result.status = 'rejected'),
    ({ result }) => (result.status = 'failed'),
    ({ response }) => (response.success = false),
    ({ response }) => (response.truncated = true),
    ({ result }) => (result.spilled = true),
    ({ result }) => (result.output[0].error = 'failed'),
    ({ result }) => (result.output[1].truncated = true),
    ({ proposal }) => (proposal.dryRun = true),
    ({ proposal }) => (proposal.arguments.dryRun = true),
    ({ call }) => (call.arguments.dryRun = true),
    ({ result }) => (result.dryRun = true),
    ({ result }) => (result.output[0].dryRun = true),
  ])
    assert.notEqual(
      receipt(change).phase,
      'operation_completed',
      String(change),
    );
});
