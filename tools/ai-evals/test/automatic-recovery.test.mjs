import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blindActions } from '../blind-actions.mjs';
import { recoverEvidence } from '../automatic-recovery.mjs';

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
