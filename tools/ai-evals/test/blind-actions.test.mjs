import assert from 'node:assert/strict';
import test from 'node:test';

import { blindActions } from '../blind-actions.mjs';

const call = (name, input = {}) => ({
  role: 'tool_call',
  name,
  content: JSON.stringify(input),
});
const result = (output) => ({
  role: 'tool_result',
  content: typeof output === 'string' ? output : JSON.stringify(output),
});
const record = { id: 'secret-id', name: 'secret-name', status: 'pending' };
const success = (data) => ({ success: true, message: 'secret', result: data });
const summarize = (name, output, input) =>
  blindActions([call(name, input), result(output)])[0].outcome;

test('only pairs an adjacent result with its call, including repeated calls', () => {
  const actions = blindActions([
    result(success([record])),
    call('create_records'),
    { role: 'assistant', content: 'secret' },
    result(success([record])),
    call('create_records'),
    result('ERROR: secret'),
    call('create_records'),
    result(success([record])),
    call('create_records'),
    { ...result(success([record])), name: 'other' },
    call('create_records'),
  ]);
  assert.deepEqual(
    actions.map(({ outcome }) => outcome),
    [
      { status: 'unknown' },
      { status: 'error' },
      { status: 'executed', writtenCount: 1 },
      { status: 'unknown' },
      { status: 'unknown' },
    ],
  );
});

test('ignores raw, truncated and unconfirmed results and keeps failures private', () => {
  for (const output of [
    'success',
    '{"success":true,',
    null,
    { result: [record] },
  ])
    assert.deepEqual(summarize('create_records', output), {
      status: 'unknown',
    });
  for (const output of [
    { success: false, result: [record] },
    { ...success([record]), error: 'secret' },
    'ERROR: secret\n{"success":true}',
  ])
    assert.deepEqual(summarize('create_records', output), { status: 'error' });
});

test('restricts counts to each tool’s own response schema', () => {
  const data = { records: [record], count: 8, groupCount: 4, status: 'secret' };
  const executed = { status: 'executed' };
  assert.deepEqual(summarize('find_records', success(data)), {
    ...executed,
    returnedCount: 1,
    totalCount: 8,
  });
  assert.deepEqual(summarize('search_records', success(data)), {
    ...executed,
    returnedCount: 1,
  });
  assert.deepEqual(summarize('group_records', success(data)), {
    ...executed,
    groupCount: 4,
  });
  assert.deepEqual(summarize('find_records', success({ count: 0 })), {
    ...executed,
    totalCount: 0,
  });
  for (const count of ['1', 'secret', 0.1, -2, 1e30])
    assert.deepEqual(summarize('find_records', success({ count })), executed);
  assert.deepEqual(summarize('other', success(data)), executed);
});

test('requires record write evidence and excludes previews, no-ops and arbitrary data', () => {
  const executed = { status: 'executed' };
  assert.deepEqual(summarize('update_record', success(record)), {
    ...executed,
    writtenCount: 1,
  });
  assert.deepEqual(summarize('delete_records', success([])), {
    ...executed,
    writtenCount: 0,
  });
  assert.deepEqual(
    summarize(
      'upsert_records',
      success({ total: 2, records: [record, record] }),
    ),
    {
      ...executed,
      writtenCount: 2,
    },
  );
  assert.deepEqual(summarize('update_record', success()), executed);
  assert.deepEqual(summarize('merge_records', success(record)), executed);
  assert.deepEqual(summarize('create_records', success(['secret'])), executed);
  assert.deepEqual(summarize('other', success([record])), executed);
});

test('proposal execution, rejection and pauses never disclose the underlying output', () => {
  const proposal = {
    toolName: 'create_one_person',
    arguments: { name: 'secret' },
  };
  const approved = { status: 'approved', proposal, output: record };
  const propose = (data) =>
    summarize('propose_tool_call', success(data), {
      toolName: proposal.toolName,
    });
  assert.deepEqual(propose(approved), { status: 'approved', writtenCount: 1 });
  assert.deepEqual(propose({ ...approved, output: undefined }), {
    status: 'approved',
  });
  assert.deepEqual(
    propose({ ...approved, proposal: { toolName: 'update_one_person' } }),
    { status: 'approved' },
  );
  for (const [status, expected] of Object.entries({
    rejected: 'denied',
    skipped: 'skipped',
    queued: 'queued',
    running: 'running',
    pending: 'pending',
    failed: 'error',
    conflict: 'error',
    secret: 'unknown',
  }))
    assert.deepEqual(propose({ ...approved, status }), { status: expected });
  assert.deepEqual(summarize('ask_question', success({ status: 'pending' })), {
    status: 'pending',
  });
});
