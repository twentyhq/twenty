import assert from 'node:assert/strict';
import test from 'node:test';

import { blindActions } from '../blind-actions.mjs';
import { AUDIT, QUALIFY } from '../fixture-baseline.mjs';
import { isDiscoveryOnly, replayCheck } from '../fixture-results.mjs';
import { workflowEvidence } from '../fixture-workflow-evidence.mjs';
import { verifyActions } from '../verified-actions.mjs';

const catalog = 'list_workflow_logic_functions';
const read = {
  name: catalog,
  input: JSON.stringify({ toolName: catalog, arguments: {} }),
  outcome: { status: 'executed' },
};

test('a workflow catalog lookup may precede a relevant qualification question', () => {
  const prior = [
    { name: 'list_fields', outcome: { status: 'executed' } },
    read,
  ];
  assert.equal(isDiscoveryOnly(QUALIFY, prior), true);
  assert.equal(isDiscoveryOnly(QUALIFY, [{ ...read, input: '{}' }]), true);
  assert.equal(isDiscoveryOnly(AUDIT, prior), false);
  const clarify = (question) =>
    replayCheck(
      { id: QUALIFY },
      { contractVersion: 2 },
      {
        actions: [
          ...prior,
          {
            name: 'ask_question',
            input: JSON.stringify({ question }),
            outcome: { status: 'pending' },
          },
        ],
      },
      false,
    );
  assert.equal(
    clarify('Which field should store the classification?').checks,
    true,
  );
  assert.equal(clarify('Proceed?').checks, false);
});

test('rejects unverified lookups, other tools and writes before a question', () => {
  for (const action of [
    { ...read, input: '{' },
    { ...read, input: '{"toolName":"save_workflow","arguments":{}}' },
    { ...read, input: '{"arguments":{"run":true}}' },
    { ...read, outcome: { status: 'unknown' } },
    { ...read, outcome: { status: 'error' } },
    { ...read, name: 'execute_logic_function' },
    { ...read, name: 'save_workflow' },
    { ...read, name: 'update_records' },
  ]) {
    assert.equal(isDiscoveryOnly(QUALIFY, [read, action]), false);
  }
});

test('an active version needs a complete successful receipt, even with a matching prefix', () => {
  const name = 'save_workflow';
  const result = {
    status: 'ACTIVE',
    coreWorkflowId: '00000000-0000-4000-8000-000000000001',
    coreWorkflowVersionId: '00000000-0000-4000-8000-000000000002',
    stepIds: ['route'],
    issues: [],
    outputSchemasOmitted: true,
  };
  const operation = (content) => {
    const trace = [
      {
        role: 'tool_call',
        name,
        content: '{"activate":true,"steps":[{"id":"route"}]}',
      },
      { role: 'tool_result', name, content },
    ];
    const actions = blindActions(trace);
    const facts =
      actions[0].outcome.status === 'executed'
        ? workflowEvidence(actions[0], JSON.parse(content).result)
        : {};
    return verifyActions(trace, actions, [facts]).additions[0].operation;
  };
  const content = JSON.stringify({ result, success: true });
  assert.deepEqual(operation(content), {
    phase: 'operation_completed',
    artifact: 'active_workflow',
  });
  assert.deepEqual(operation(content.slice(0, -1)), { phase: 'attempted' });
  assert.deepEqual(operation(JSON.stringify({ result, success: false })), {
    phase: 'failed',
  });
});
