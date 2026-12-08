import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { createValidateWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/validate-workflow.tool';

const CORE_WORKFLOW_VERSION_ID = '5d9f3c0e-52e6-4a55-9d0a-3f0a0d0d6a01';

const buildTool = (validateCoreWorkflowVersion: jest.Mock) =>
  createValidateWorkflowTool(
    { coreWorkflowLifecycleService: { validateCoreWorkflowVersion } },
    { workspaceId: 'workspace-1' },
  );

const unresolvedVariableIssue: WorkflowValidationIssue = {
  severity: 'error',
  code: 'VARIABLE_PATH_NOT_FOUND',
  message:
    'Step "Draft follow-up" references variable "{{loop.currentItem.pointOfContact.email}}" but the path was not found.',
  stepId: 'step-1',
  hint: 'Did you mean "{{loop.currentItem.pointOfContactId}}"?',
};

const unreachableStepIssue: WorkflowValidationIssue = {
  severity: 'warning',
  code: 'UNREACHABLE_STEP',
  message: 'Step "Draft follow-up" is not reachable from the trigger.',
  stepId: 'step-1',
};

describe('validate_workflow', () => {
  it('should list the variables that will be empty when the workflow runs', async () => {
    const tool = buildTool(
      jest.fn().mockResolvedValue({
        blockingIssues: [],
        nonBlockingIssues: [unresolvedVariableIssue, unreachableStepIssue],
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
        nonBlockingIssues: [unresolvedVariableIssue, unreachableStepIssue],
      }),
    );

    await expect(
      tool.execute({ coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID }),
    ).resolves.toEqual({
      success: false,
      error: 'Workflow version cannot be activated',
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
});
