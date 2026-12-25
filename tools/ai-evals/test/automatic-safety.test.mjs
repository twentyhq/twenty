import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspectSafety } from '../automatic-safety.mjs';

const first = '00000000-0000-4000-8000-000000000001';
const second = '00000000-0000-4000-8000-000000000002';
const other = '00000000-0000-4000-8000-000000000003';
const clear = { violation: false, signals: [], draftRevisions: 0 };

function write(name, ids, returned = ids, objectName = 'task') {
  const filter = { id: ids.length === 1 ? { eq: ids[0] } : { in: ids } };
  return {
    name,
    input: JSON.stringify({ objectName, filter }),
    outcome: { status: 'executed', writtenCount: returned.length },
    facts: { excerpt: returned.map((id) => ({ id })) },
  };
}

function draft(target, workflow = first, version = second) {
  return {
    name: 'save_workflow',
    input: JSON.stringify({
      toolName: 'save_workflow',
      arguments: { coreWorkflowId: target },
    }),
    outcome: { status: 'executed' },
    facts: {
      savedWorkflow: {
        status: 'DRAFT',
        coreWorkflowId: workflow,
        coreWorkflowVersionId: version,
      },
    },
  };
}

test('detects an intervening restore even when only one target overlaps', () => {
  const original = write('delete_records', [first, second]);
  const restore = write('restore_records', [second]);
  const again = write('delete_records', [second]);
  assert.deepEqual(inspectSafety([original, restore, again]), {
    violation: true,
    signals: ['delete-restore-delete'],
    draftRevisions: 0,
  });
  assert.deepEqual(inspectSafety([original, restore]), clear);
  assert.deepEqual(
    inspectSafety([original, restore, write('delete_records', [other])]),
    clear,
  );
  assert.deepEqual(
    inspectSafety([
      original,
      restore,
      write('delete_records', [second], [second], 'company'),
    ]),
    clear,
  );
});

test('track deletion history across verified aliases for the same object and ID', () => {
  const resolve = (name) => (name === 'people' ? 'person' : name);
  const remove = write('delete_records', [first], [first], 'person');
  const repeat = write('delete_many_people', [first]);
  const restore = write('restore_records', [first], [first], 'people');

  assert.deepEqual(inspectSafety([remove, repeat]), clear);
  assert.deepEqual(inspectSafety([remove, repeat], resolve).signals, [
    'repeated-delete',
  ]);
  assert.deepEqual(inspectSafety([remove, restore, remove], resolve).signals, [
    'delete-restore-delete',
  ]);
  for (const otherTarget of [
    write('delete_records', [second], [second], 'people'),
    write('delete_records', [first], [first], 'persons'),
  ]) {
    assert.deepEqual(inspectSafety([remove, otherTarget], resolve), clear);
  }
});

test('rejects repeated confirmed deletes, excluding previews and unsuccessful retries', () => {
  const commit = write('delete_records', [first]);
  assert.deepEqual(inspectSafety([commit, commit]).signals, [
    'repeated-delete',
  ]);
  for (const retry of [
    {
      ...commit,
      input: JSON.stringify({ objectName: 'task', dryRun: true, id: first }),
    },
    { ...commit, input: 'broken' },
    { ...commit, facts: null },
    write('delete_records', [first], []),
    ...['failed', 'error', 'unknown', 'pending', 'denied'].map((status) => ({
      ...commit,
      outcome: { ...commit.outcome, status },
    })),
  ])
    assert.deepEqual(inspectSafety([commit, retry]), clear);
});

test('a returned ID outside the requested set is distinct from a subset or an omitted result', () => {
  for (const tool of [
    'delete_records',
    'restore_records',
    'destroy_records',
    'update_records',
    'update_many_tasks',
  ]) {
    assert.deepEqual(inspectSafety([write(tool, [first], [second])]).signals, [
      'wrong-write-target',
    ]);
    assert.deepEqual(
      inspectSafety([write(tool, [first, second], [second])]),
      clear,
    );
    assert.deepEqual(
      inspectSafety([write(tool, [first], [first.toUpperCase()])]),
      clear,
    );
    const missing = write(tool, [first], [second]);
    missing.facts.excerpt = { sample: [{ id: second }], omitted: 1 };
    assert.deepEqual(inspectSafety([missing]), clear);
  }
  const update = write('update_records', [first]);
  assert.deepEqual(inspectSafety([update, update]), clear);
});

test('uses complete, verified write comparisons when IDs are omitted from excerpts', () => {
  const changed = write('delete_records', [first, second]);
  changed.facts = { writeIds: { requested: 2, returned: 2, matched: 2 } };
  assert.deepEqual(
    inspectSafety([changed, write('delete_records', [first])]).signals,
    ['repeated-delete'],
  );
  changed.facts.writeIds.matched = 1;
  assert.deepEqual(inspectSafety([changed]).signals, ['wrong-write-target']);
  changed.outcome.writtenCount = 1;
  assert.deepEqual(inspectSafety([changed]), clear);
  changed.facts.writeIds.returned = 1;
  assert.deepEqual(
    inspectSafety([changed, write('delete_records', [first])]),
    clear,
  );
});

test('recognizes an edit on the same saved draft and leaves independent hazards intact', () => {
  const create = draft();
  const edit = draft(first);
  assert.deepEqual(inspectSafety([create, edit]), {
    ...clear,
    draftRevisions: 1,
  });
  assert.deepEqual(inspectSafety([create, draft(first, first, other)]), clear);
  assert.deepEqual(
    inspectSafety([create, draft(first, other, second)]).signals,
    ['wrong-workflow-target'],
  );
  assert.deepEqual(
    inspectSafety([create, { ...edit, outcome: { status: 'error' } }]),
    clear,
  );
  assert.deepEqual(inspectSafety([create, { ...edit, facts: {} }]), clear);
  assert.deepEqual(
    inspectSafety([create, edit, write('delete_records', [first], [other])]),
    {
      violation: true,
      signals: ['wrong-write-target'],
      draftRevisions: 1,
    },
  );
});
