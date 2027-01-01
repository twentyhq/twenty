import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import {
  WorkflowVersionValidationException,
  WorkflowVersionValidationExceptionCode,
} from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
import { DuplicateWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/duplicate-workflow.tool';
import { buildWorkflowToolExecutor } from 'src/modules/workflow/workflow-tools/tools/__tests__/utils/build-workflow-tool-executor.util';

const CORE_WORKFLOW_ID = 'b3b8a4f0-0000-4000-8000-000000000000';
const CORE_WORKFLOW_VERSION_ID = 'b3b8a4f0-0000-4000-8000-000000000001';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: 'workspace-id' },
} as WorkspaceAuthContext;

const buildTool = () => {
  const coreWorkflowMutationService = {
    duplicateWorkflow: jest
      .fn()
      .mockResolvedValue({ id: 'copy-id', name: 'Flow (Duplicate)' }),
  };

  const tool = buildWorkflowToolExecutor({
    tool: new DuplicateWorkflowTool(coreWorkflowMutationService as never),
    context: { workspaceId: 'workspace-id', authContext: AUTH_CONTEXT },
  });

  return { tool, coreWorkflowMutationService };
};

describe('DuplicateWorkflowTool', () => {
  it('should duplicate the given version and return the new workflow', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    const result = await tool.execute({
      coreWorkflowId: CORE_WORKFLOW_ID,
      coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
    });

    expect(coreWorkflowMutationService.duplicateWorkflow).toHaveBeenCalledTimes(
      1,
    );

    expect(coreWorkflowMutationService.duplicateWorkflow).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      authContext: AUTH_CONTEXT,
      coreWorkflowIdToDuplicate: CORE_WORKFLOW_ID,
      coreWorkflowVersionIdToCopy: CORE_WORKFLOW_VERSION_ID,
    });
    expect(result.success).toBe(true);
    expect(result.result).toEqual({
      coreWorkflowId: 'copy-id',
      name: 'Flow (Duplicate)',
    });
  });

  it('should return a failure result when duplication throws', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    coreWorkflowMutationService.duplicateWorkflow.mockRejectedValue(
      new Error('Workflow version to copy not found'),
    );

    const result = await tool.execute({
      coreWorkflowId: CORE_WORKFLOW_ID,
      coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Workflow version to copy not found');
  });

  it('should return the issues of a version that is refused', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    coreWorkflowMutationService.duplicateWorkflow.mockRejectedValue(
      new WorkflowVersionValidationException(
        WorkflowVersionValidationExceptionCode.MALFORMED_WORKFLOW_VERSION,
        [
          {
            severity: 'error',
            code: 'OBJECT_NOT_FOUND',
            message: 'Step "Create" targets object "ghost"',
            stepId: 'step-1',
          },
        ],
      ),
    );

    const result = await tool.execute({
      coreWorkflowId: CORE_WORKFLOW_ID,
      coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
    });

    expect(result.result).toEqual({
      issues: [
        {
          code: 'OBJECT_NOT_FOUND',
          message: 'Step "Create" targets object "ghost"',
          stepId: 'step-1',
        },
      ],
      warnings: [],
    });
  });
});
