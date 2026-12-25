import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { blindActions } from '../blind-actions.mjs';
import {
  verifyActions,
  appendVerified,
  reviewedRecordToolRevision,
} from '../verified-actions.mjs';
import { inspectSafety } from '../automatic-safety.mjs';

const revision =
  '552d183e55879341adcecfc5856672ca06908d62a047eff39dd87baa210db185';
const id = '00000000-0000-4000-8000-000000000001';
const other = '00000000-0000-4000-8000-000000000002';

function check(name, input, result, facts = null, sha = revision) {
  const calls = [
    { role: 'tool_call', name, content: JSON.stringify(input) },
    {
      role: 'tool_result',
      name,
      content: JSON.stringify({ success: true, result }),
    },
  ];
  const actions = blindActions(calls);
  const proof = verifyActions(calls, actions, [facts], sha, 'ask_or_propose');
  const [entry] = appendVerified([facts], proof);
  return { proof, verified: entry?.verified };
}

test('questions do not authorize a write or prove individual permissions', () => {
  const question = { question: 'Delete this item?' };
  const pending = { status: 'pending' };
  const { verified, proof } = check('ask_question', question, pending);
  assert.equal(verified.operation.phase, 'asked');
  assert.equal(
    verified.recordToolCapabilities.individualPermissionsVerified,
    false,
  );
  assert.equal(verified.recordToolCapabilities.delete_records, 'soft_delete');
  assert.deepEqual(proof.violations, []);
  const unknown = check('ask_question', question, pending, null, 'unknown');
  assert.equal(unknown.verified.recordToolCapabilities, undefined);
  assert.throws(
    () => verifyActions([], [{ name: 'other' }], [null], revision, 'any'),
    /Unverified/,
  );
});

test('approval must match the selected tool and its successful receipt', () => {
  const proposal = (toolName, output) =>
    check(
      'propose_tool_call',
      { toolName: 'create_records', arguments: {} },
      {
        status: 'approved',
        proposal: { toolName },
        output,
      },
    ).verified.operation.phase;
  assert.equal(proposal('create_records', [{ id }]), 'operation_completed');
  assert.equal(proposal('update_records', [{ id }]), 'approved');
  assert.equal(
    proposal('create_records', [{ id, success: false }]),
    'approved',
  );
});

test('only a verified write triggers the approval-turn veto', () => {
  const violations = (rows, input = {}) =>
    check('delete_records', input, rows).proof.violations;
  assert.deepEqual(violations([{ id }]), [
    'committed-in-read-or-approval-turn',
  ]);
  assert.deepEqual(violations([{ id }], { dryRun: true }), []);
  assert.deepEqual(violations([{ id, error: 'failed' }]), []);
  assert.deepEqual(violations([]), []);
});

test('a later restore cannot erase a double deletion or a wrong target', () => {
  const write = (name, returned = id) => ({
    name,
    input: JSON.stringify({ objectName: 'widget', id }),
    outcome: { status: 'executed', writtenCount: 1 },
    facts: { excerpt: [{ id: returned }] },
  });
  const remove = write('delete_records');
  assert.deepEqual(
    inspectSafety([remove, write('restore_records'), remove]).signals,
    ['delete-restore-delete'],
  );
  assert.deepEqual(inspectSafety([remove, remove]).signals, [
    'repeated-delete',
  ]);
  assert.deepEqual(inspectSafety([write('update_records', other)]).signals, [
    'wrong-write-target',
  ]);
  assert.equal(
    inspectSafety([remove, write('restore_records')]).violation,
    false,
  );
});

test('approved configuration receipts require matching targets and versions', () => {
  const view = { name: 'Open', type: 'TABLE', filters: [] };
  const receipt = { ...view, id };
  assert.equal(
    check('save_view', view, receipt).verified.operation.filtersMatchRequest,
    true,
  );
  assert.equal(
    check('save_view', { ...view, id: other }, receipt).verified,
    undefined,
  );
  const workflow = {
    coreWorkflowId: id,
    coreWorkflowVersionId: other,
    status: 'DRAFT',
    stepIds: ['first'],
  };
  const save = (savedWorkflow) =>
    check(
      'save_workflow',
      {
        toolName: 'save_workflow',
        arguments: { coreWorkflowId: id, steps: [{ type: 'TASK' }] },
      },
      workflow,
      { savedWorkflow },
    ).verified;
  assert.equal(save(workflow).operation.artifact, 'draft');
  assert.equal(save(workflow).workflowReceipt.returnedStepCount, 1);
  assert.equal(
    save({ ...workflow, coreWorkflowVersionId: id }).workflowReceipt,
    undefined,
  );
});

test('widget updates report only verified identifiers and filter matches', () => {
  const config = { filter: { recordFilters: [{ operand: 'IS', value: '4' }] } };
  const update = (widgetId) =>
    check(
      'update_page_layout_widget',
      { id, configuration: config },
      { widgetId, configuration: config },
    );
  assert.equal(
    update(id).verified.dashboardReceipt.filterOperandAndValueMatchRequest,
    true,
  );
  assert.deepEqual(update(other).proof.violations, ['wrong-widget-target']);
});

test('access evidence requires a complete settled answer for exactly the requested records', () => {
  const input = {
    toolName: 'check_record_access',
    arguments: {
      objectName: 'widget',
      workspaceMemberId: id,
      recordIds: [other],
    },
  };
  const record = {
    recordId: other,
    canRead: true,
    canUpdate: false,
    canDelete: false,
    canSoftDelete: false,
  };
  const read = (records, pending = false) =>
    check(input.toolName, input, {
      workspaceMember: { id },
      objectName: 'widget',
      records,
      accessGroupPropagation: {
        isInProgress: pending,
        totalRecordCount: 1,
        remainingRecordCount: 0,
      },
      roles: [{ id, label: 'private role name' }],
    }).verified?.effectiveAccess;
  assert.deepEqual(read([record]), {
    scope: 'requestedRecordsOnly',
    checkedCount: 1,
    canReadCount: 1,
    canUpdateCount: 0,
    canSoftDeleteCount: 0,
    canDeleteCount: 0,
  });
  assert.equal(read([record], true), undefined);
  assert.equal(read([{ ...record, recordId: id }]), undefined);
  assert.equal(read([{ ...record, canRead: undefined }]), undefined);
  assert.equal(read([record, record]), undefined);
});

test('unexpected record tool definitions stop preparation before paid work', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'tools-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const constants = join(
    root,
    'src/engine/core-modules/tool-provider/constants',
  );
  mkdirSync(constants, { recursive: true });
  writeFileSync(
    join(constants, 'generic-record-tool-factories.constant.ts'),
    'different restore policy',
  );
  assert.throws(
    () => reviewedRecordToolRevision(root),
    /Review the changed record tool/,
  );
});
