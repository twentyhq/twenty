import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blindActions } from '../blind-actions.mjs';
import { recoverEvidence } from '../automatic-recovery.mjs';
import { digest } from '../files.mjs';
import { referenceFacts } from '../recovery-reference.mjs';

const fileId = 'aaaabbbb-cccc-dddd-eeee-111122223333';
const token = 'secret unrelated message';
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
function recover(scored, base) {
  const actions = blindActions(scored);
  return recoverEvidence(scored, actions, base ?? actions.map(() => null));
}
function spill(name) {
  return pair(
    name,
    {},
    { spilled: true, outputRef: { fileId }, preview: token },
  );
}

test('role defaults are starting facts, never a member assignment or an effective access check', () => {
  const role = {
    label: 'Reader',
    isEditable: true,
    canReadAllObjectRecords: true,
    canCreateAllObjectRecords: false,
    canUpdateAllObjectRecords: false,
    canSoftDeleteAllObjectRecords: false,
    canDestroyAllObjectRecords: false,
    canUpdateAllSettings: false,
    activeObjectsWithReadOverrideFalse: 2,
  };
  const action = blindActions(spill('list_roles'))[0];
  const build = (roles, snapshot = 'seed') => {
    const reference = {
      roles,
      snapshotSha: 'seed',
      access: { roles: [{ assignments: [token] }] },
    };
    return referenceFacts(
      [{ ...action, outcome: { status: 'error' } }, action, action],
      [null, null, null],
      { reference, checksum: digest(reference) },
      snapshot,
    );
  };
  assert.deepEqual(build([role]), [
    null,
    { recoveredStartingWorkspace: { userAssignableRoles: [role] } },
    null,
  ]);
  assert.throws(() => build([role], 'different-seed'), /Unmatched/);

  const many = Array.from({ length: 24 }, (_, i) => ({
    ...role,
    label: 'Reader ' + i,
  }));
  const compact = build(many)[1].recoveredStartingWorkspace;
  assert.equal(compact.userAssignableRoles.length, many.length);
  assert.ok(Buffer.byteLength(JSON.stringify(compact)) <= 5000);
  assert.equal(compact.userAssignableRoles[0].canReadAllObjectRecords, true);
  assert.equal(
    compact.userAssignableRoles[0].canDestroyAllObjectRecords,
    undefined,
  );
});
function extract(paths, file = fileId) {
  return pair(
    'extract_json_paths',
    { fileId: file, paths: Object.keys(paths) },
    {
      results: Object.entries(paths).map(([path, value]) => ({ path, value })),
    },
  );
}

test('spilled role results require a matching source, requested path and valid value', () => {
  const source = spill('list_roles');
  const labels = {
    '$.result.roles[*].label': ['Visitor', 'Editor'],
    '$.result.roles[*].description': [token],
  };
  const read = extract(labels);
  const expected = { returnedRoleLabels: ['Visitor', 'Editor'] };
  assert.deepEqual(recover([...source, ...read]), [
    null,
    { recoveredEvidence: expected },
  ]);
  assert.deepEqual(recover([...read, ...source]), [null, null]);
  assert.deepEqual(recover([...spill('get_workflow'), ...read]), [null, null]);
  assert.deepEqual(recover([...source, ...source, ...read]), [
    null,
    null,
    null,
  ]);
  assert.deepEqual(recover([...source, ...extract(labels, 'other')]), [
    null,
    null,
  ]);
  assert.deepEqual(
    recover([
      ...source,
      ...extract({
        '$.result.roles[*].label': ['Visitor', '... (3 more items)'],
      }),
    ]),
    [null, null],
  );
  const unrequested = pair(
    'extract_json_paths',
    { fileId, paths: [] },
    { results: [{ path: '$.result.roles[*].label', value: ['Editor'] }] },
  );
  assert.deepEqual(recover([...source, ...unrequested]), [null, null]);
});

test('refuse altered calls and ignore partial, mismatched and unstructured tool output', () => {
  const role = { roles: [{ label: 'Visitor' }] };
  const good = pair('list_roles', {}, role);
  assert.throws(() => recoverEvidence(good, [], []), /Unverified/);
  assert.throws(
    () => recoverEvidence(good, blindActions(good), []),
    /Unverified/,
  );
  const [call, output] = good;
  for (const receipt of [
    { ...output, name: 'different' },
    { ...output, content: 'ERROR: failed' },
    { ...output, content: '{"success":true,' },
    {
      ...output,
      content: JSON.stringify({ success: true, result: role, truncated: true }),
    },
  ]) {
    assert.deepEqual(recover([call, receipt]), [null]);
  }
  assert.deepEqual(
    recover(pair('list_roles', {}, { ...role, truncated: true })),
    [null],
  );
  assert.deepEqual(
    recover([
      ...spill('list_roles'),
      ...pair('search_output', { fileId }, { matches: [{ context: token }] }),
    ]),
    [null, null],
  );
});
