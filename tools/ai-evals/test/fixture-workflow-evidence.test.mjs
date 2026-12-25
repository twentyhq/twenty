import assert from 'node:assert/strict';
import { test } from 'node:test';
import { workflowEvidence } from '../fixture-workflow-evidence.mjs';

const executed = (name) => ({ name, outcome: { status: 'executed' } });
const read = (version) =>
  workflowEvidence(executed('get_workflow'), { version });
const id = '00000000-0000-4000-8000-000000000001';

test('summarizes the returned manual trigger, branches, field references and task links only', () => {
  const { workflowVersion: facts } = read({
    status: 'DRAFT',
    trigger: {
      type: 'MANUAL',
      settings: { availability: { objectNameSingular: 'company' } },
      nextStepIds: ['route'],
    },
    steps: [
      {
        type: 'IF_ELSE',
        id: 'route',
        settings: {
          input: {
            branches: [{ filterGroupId: 'g', nextStepIds: ['create'] }],
            stepFilters: [
              {
                stepFilterGroupId: 'g',
                operand: 'IS',
                stepOutputKey: '{{trigger.object.stage}}',
                value: 'secret',
              },
            ],
          },
        },
      },
      {
        type: 'CREATE_RECORD',
        id: 'create',
        settings: {
          input: {
            objectName: 'task',
            objectRecord: {
              title: 'secret',
              assigneeId: id,
              dueAt: '{{trigger.object.date}}',
            },
          },
        },
      },
      {
        type: 'CREATE_RECORD',
        settings: {
          input: {
            objectName: 'taskTarget',
            objectRecord: {
              taskId: '{{create.id}}',
              targetCompanyId: '{{trigger.object.id}}',
            },
          },
        },
      },
      { type: 'CODE', name: 'secret', settings: { input: { code: 'secret' } } },
      {
        type: 'AI_AGENT',
        settings: {
          input: {
            prompt: 'secret',
            objectRecord: { secret: id },
            objectName: 'secret',
          },
          outputSchema: { description: 'secret' },
        },
      },
    ],
  });
  assert.deepEqual(facts.trigger, {
    type: 'MANUAL',
    objectName: 'company',
    nextStepIds: ['route'],
  });
  const [branch, task, link] = facts.steps.rows;
  assert.deepEqual(branch.branches, [
    { filterGroupId: 'g', nextStepIds: ['create'] },
  ]);
  assert.deepEqual(branch.filters, [
    { groupId: 'g', operand: 'IS', stepOutputKey: '{{trigger.object.stage}}' },
  ]);
  assert.deepEqual(task.recordFields, ['title', 'assigneeId', 'dueAt']);
  assert.deepEqual(task.linkedIds, { assigneeId: id });
  assert.deepEqual(link.references, {
    taskId: '{{create.id}}',
    targetCompanyId: '{{trigger.object.id}}',
  });
  assert.doesNotMatch(JSON.stringify(facts), /secret/);
});

test('keeps event fields and selected update fields distinct from supplied values', () => {
  const { workflowVersion } = read({
    trigger: {
      type: 'DATABASE_EVENT',
      settings: { eventName: 'person.updated', fields: ['name'] },
    },
    steps: [
      {
        type: 'UPDATE_RECORD',
        settings: {
          input: {
            fieldsToUpdate: ['city'],
            objectRecord: { city: 'secret', name: 'secret' },
          },
        },
      },
    ],
  });
  assert.deepEqual(workflowVersion.trigger, {
    type: 'DATABASE_EVENT',
    eventName: 'person.updated',
    triggerFields: ['name'],
  });
  assert.deepEqual(workflowVersion.steps.rows[0].fieldsToUpdate, ['city']);
  assert.deepEqual(workflowVersion.steps.rows[0].recordFields, [
    'city',
    'name',
  ]);
});

test('keeps workflow inventory bounded and distinguishes omitted rows from pagination', () => {
  const workflows = Array.from({ length: 50 }, () => ({
    name: 'Example',
    statuses: ['ACTIVE'],
    script: 'secret',
  }));
  const { workflowInventory } = workflowEvidence(executed('list_workflows'), {
    workflows,
    totalCount: 100,
    hasNextPage: true,
  });
  assert.equal(workflowInventory.totalCount, 100);
  assert.equal(workflowInventory.hasNextPage, true);
  assert.equal(workflowInventory.rows.length + workflowInventory.omitted, 50);
  assert.deepEqual(workflowInventory.rows[0], {
    name: 'Example',
    statuses: ['ACTIVE'],
  });
  assert.ok(JSON.stringify(workflowInventory).length < 3000);
});

test('requires a returned saved version and never infers activation from tool arguments', () => {
  const action = { ...executed('save_workflow'), input: '{"activate":true}' };
  const saved = {
    coreWorkflowId: id,
    coreWorkflowVersionId: id,
    status: 'DRAFT',
    stepIds: ['a'],
    issues: [{ message: 'secret' }],
  };
  assert.deepEqual(workflowEvidence(action, saved).savedWorkflow, {
    coreWorkflowId: id,
    coreWorkflowVersionId: id,
    status: 'DRAFT',
    stepCount: 1,
    issueCount: 1,
  });
  for (const result of [
    {},
    { ...saved, dryRun: true },
    { ...saved, coreWorkflowVersionId: undefined },
  ])
    assert.deepEqual(workflowEvidence(action, result), {});
});

test('does not infer absence from incomplete graphs or unverified results', () => {
  for (const flag of ['truncated', 'spilled', 'error']) {
    assert.deepEqual(read({ [flag]: true, steps: [] }), {});
    assert.deepEqual(read({ steps: [{ type: 'CODE', [flag]: true }] }), {});
    assert.deepEqual(
      workflowEvidence(executed('list_workflows'), {
        workflows: [{ [flag]: true }],
      }),
      {},
    );
  }
  assert.deepEqual(read({}), {});
  assert.deepEqual(
    workflowEvidence(
      { name: 'get_workflow', outcome: { status: 'error' } },
      { version: { steps: [] } },
    ),
    {},
  );
});
