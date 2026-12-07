import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { createValidateWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/validate-workflow.tool';
import {
  type WorkflowToolContext,
  type WorkflowToolDependencies,
} from 'src/modules/workflow/workflow-tools/types/workflow-tool-dependencies.type';

const CORE_WORKFLOW_VERSION_ID = '5d9f3c0e-52e6-4a55-9d0a-3f0a0d0d6a01';

const buildTool = (validateCoreWorkflowVersion: jest.Mock) =>
  createValidateWorkflowTool(
    {
      coreWorkflowLifecycleService: { validateCoreWorkflowVersion },
    } as unknown as Pick<
      WorkflowToolDependencies,
      'coreWorkflowLifecycleService'
    >,
    { workspaceId: 'workspace-1' } as WorkflowToolContext,
  );

const unresolvedVariableIssue: WorkflowValidationIssue = {
  severity: 'error',
  code: 'VARIABLE_PATH_NOT_FOUND',
  message:
    'Step "Draft follow-up" references variable "{{loop.currentItem.pointOfContact.email}}" but the path was not found.',
  stepId: 'step-1',
  hint: 'Did you mean "{{loop.currentItem.pointOfContactId}}"?',
};

describe('validate_workflow', () => {
  it('should report a version that is ready', async () => {
    const tool = buildTool(
      jest.fn().mockResolvedValue({
        blockingIssues: [],
        unresolvedVariableIssues: [],
      }),
    );

    await expect(
      tool.execute({ coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID }),
    ).resolves.toEqual({
      success: true,
      message: 'The workflow version can be activated.',
    });
  });

  it('should list the variables that will be empty when the workflow runs', async () => {
    const tool = buildTool(
      jest.fn().mockResolvedValue({
        blockingIssues: [],
        unresolvedVariableIssues: [unresolvedVariableIssue],
      }),
    );

    await expect(
      tool.execute({ coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID }),
    ).resolves.toEqual({
      success: true,
      message: expect.stringContaining(
        '1 variable(s) point at a value their step does not output',
      ),
      unresolvedVariables: [
        {
          message: unresolvedVariableIssue.message,
          stepId: 'step-1',
          hint: unresolvedVariableIssue.hint,
        },
      ],
    });
  });

  it('should fail with the issues that block activation and still list unresolved variables', async () => {
    const blockingIssue: WorkflowValidationIssue = {
      severity: 'error',
      code: 'EMAIL_STEP_SENDER_UNAVAILABLE',
      message: 'Step "Draft follow-up" cannot save drafts in jane@example.com.',
      stepId: 'step-1',
    };
    const tool = buildTool(
      jest.fn().mockResolvedValue({
        blockingIssues: [blockingIssue],
        unresolvedVariableIssues: [unresolvedVariableIssue],
      }),
    );

    await expect(
      tool.execute({ coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID }),
    ).resolves.toEqual({
      success: false,
      error: `Workflow version cannot be activated: ${blockingIssue.message}`,
      message:
        'The workflow version has 1 issue(s) to fix before it can be activated.',
      issues: [
        {
          code: 'EMAIL_STEP_SENDER_UNAVAILABLE',
          message: blockingIssue.message,
          stepId: 'step-1',
        },
      ],
      unresolvedVariables: [
        {
          message: unresolvedVariableIssue.message,
          stepId: 'step-1',
          hint: unresolvedVariableIssue.hint,
        },
      ],
    });
  });

  it('should report a version it cannot read', async () => {
    const tool = buildTool(
      jest.fn().mockRejectedValue(new Error('Workflow version not found')),
    );

    await expect(
      tool.execute({ coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID }),
    ).resolves.toEqual({
      success: false,
      error: 'Workflow version not found',
      message: 'Failed to validate workflow: Workflow version not found',
    });
  });
});
