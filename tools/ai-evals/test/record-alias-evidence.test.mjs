import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accessEvidence } from '../access-evidence.mjs';
import { recoverEvidence } from '../automatic-recovery.mjs';
import { blindActions } from '../blind-actions.mjs';
import { digest } from '../files.mjs';
import { enrichMetadata } from '../fixture-metadata.mjs';
import { createObjectNameResolver } from '../record-object-names.mjs';
import { referenceFacts } from '../recovery-reference.mjs';

const resolve = createObjectNameResolver([
  { id: '1', nameSingular: 'company', namePlural: 'companies' },
  { id: '2', nameSingular: 'person', namePlural: 'people' },
  { id: '3', nameSingular: 'call', namePlural: 'calls' },
]);
const trace = (name, args, result) => [
  { role: 'tool_call', name, content: JSON.stringify(args) },
  {
    role: 'tool_result',
    name,
    content: JSON.stringify({ success: true, result }),
  },
];

test('seed field evidence follows known aliases while preserving the original actions and field names', () => {
  const scored = [
    ...trace('list_fields', { objectName: 'companies' }, { fields: [] }),
    ...trace(
      'list_objects',
      { objectName: 'company', includeFields: true },
      { objects: [] },
    ),
    ...trace('list_fields', { objectName: 'people' }, { fields: [] }),
    ...trace('list_fields', { objectName: 'persons' }, { fields: [] }),
  ];
  const actions = blindActions(scored);
  const base = actions.map(() => null);
  const fields = [{ name: 'people', label: 'People' }];
  const fixture = { contractVersion: 2, catalog: { fields } };
  assert.deepEqual(enrichMetadata(scored, actions, base, fixture, resolve), [
    {
      startingWorkspaceBeforeActions: { activeNonSystemCompanyFields: fields },
    },
    null,
    null,
    null,
  ]);
  const reference = {
    snapshotSha: 'seed',
    fields: { company: ['people'], person: ['name'] },
  };
  const source = { reference, checksum: digest(reference) };
  const recovered = (activeFieldNames) => ({
    recoveredStartingWorkspace: { activeFieldNames },
  });
  assert.deepEqual(referenceFacts(actions, base, source, 'seed', resolve), [
    recovered({ company: ['people'] }),
    null,
    recovered({ person: ['name'] }),
    null,
  ]);
  assert.deepEqual(blindActions(scored), actions);
});

test('recovery requires exactly one matching object and does not infer a plural from its spelling', () => {
  const company = { nameSingular: 'company', fields: [{ name: 'people' }] };
  const recover = (objects, resolver = resolve) => {
    const scored = trace(
      'list_objects',
      { objectName: 'companies', includeFields: true },
      { objects },
    );
    return recoverEvidence(scored, blindActions(scored), [null], resolver)[0];
  };
  assert.deepEqual(recover([company]), {
    recoveredEvidence: {
      objectName: 'company',
      returnedFieldNames: ['people'],
    },
  });
  assert.equal(recover([company], createObjectNameResolver()), null);
  assert.equal(recover([company, company]), null);
  assert.equal(recover([{ ...company, nameSingular: 'person' }]), null);
  assert.equal(recover([{ ...company, spilled: true }]), null);
});

test('recovering omitted field names canonicalizes the object only', () => {
  const scored = trace(
    'list_fields',
    { toolName: 'list_fields', arguments: { objectName: 'people' } },
    { fields: [{ name: 'companies' }] },
  );
  const facts = [{ omittedForSize: true }];
  const [result] = recoverEvidence(
    scored,
    blindActions(scored),
    facts,
    resolve,
  );
  assert.deepEqual(result.recoveredEvidence, {
    objectName: 'person',
    returnedFieldNames: ['companies'],
  });
});

test('activity recovery for aliased objects keeps the same fields as a singular request', () => {
  const read = (objectName) => {
    const scored = trace(
      'find_records',
      { objectName },
      { records: [{ outcome: 'ANSWERED' }] },
    );
    return recoverEvidence(scored, blindActions(scored), [null], resolve)[0];
  };
  assert.deepEqual(read('calls'), read('call'));
  assert.equal(
    read('calls').recoveredEvidence.activitySample[0].outcome,
    'ANSWERED',
  );
  assert.equal(read('callsExtra'), null);
});

test('access evidence accepts a verified alias without relaxing member or record identity', () => {
  const workspaceMemberId = '00000000-0000-4000-8000-000000000001';
  const recordId = '00000000-0000-4000-8000-000000000002';
  const name = 'check_record_access';
  const input = {
    toolName: name,
    arguments: {
      objectName: 'people',
      workspaceMemberId,
      recordIds: [recordId],
    },
  };
  const result = {
    objectName: 'person',
    workspaceMember: { id: workspaceMemberId },
    records: [
      {
        recordId,
        canRead: true,
        canUpdate: false,
        canSoftDelete: false,
        canDelete: false,
      },
    ],
    accessGroupPropagation: {
      isInProgress: false,
      remainingRecordCount: 0,
      totalRecordCount: 1,
    },
  };
  const [action] = blindActions(trace(name, input, result));
  assert.equal(accessEvidence(action, result), undefined);
  assert.equal(accessEvidence(action, result, resolve).checkedCount, 1);
  for (const change of [
    { objectName: 'company' },
    { workspaceMember: { id: recordId } },
    { records: [{ ...result.records[0], recordId: workspaceMemberId }] },
  ]) {
    assert.equal(
      accessEvidence(action, { ...result, ...change }, resolve),
      undefined,
    );
  }
});
