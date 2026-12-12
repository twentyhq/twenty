import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { DiscardWorkflowDraftTool } from 'src/modules/workflow/workflow-tools/tools/discard-workflow-draft.tool';
import { buildWorkflowToolExecutor } from 'src/modules/workflow/workflow-tools/tools/__tests__/utils/build-workflow-tool-executor.util';

const CORE_WORKFLOW_VERSION_ID = 'b3b8a4f0-0000-4000-8000-000000000001';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: 'workspace-id' },
} as WorkspaceAuthContext;

const buildTool = () => {
  const coreWorkflowMutationService = {
    discardDraftVersion: jest.fn().mockResolvedValue('core-workflow-id'),
  };

  const tool = buildWorkflowToolExecutor({
    tool: new DiscardWorkflowDraftTool(coreWorkflowMutationService as never),
    context: { workspaceId: 'workspace-id', authContext: AUTH_CONTEXT },
  });

  return { tool, coreWorkflowMutationService };
};

describe('DiscardWorkflowDraftTool', () => {
  it('should discard the draft version', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    const result = await tool.execute({
      coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
    });

    expect(
      coreWorkflowMutationService.discardDraftVersion,
    ).toHaveBeenCalledTimes(1);

    expect(
      coreWorkflowMutationService.discardDraftVersion,
    ).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
    });
    expect(result.success).toBe(true);
    expect(result.result).toEqual({
      coreWorkflowId: 'core-workflow-id',
      coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
    });
  });

  it('should report not found when the version does not exist', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    coreWorkflowMutationService.discardDraftVersion.mockResolvedValue(null);

    const result = await tool.execute({
      coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Workflow version not found');
  });

  it('should return a failure result when the version is not a draft', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    coreWorkflowMutationService.discardDraftVersion.mockRejectedValue(
      new Error('Workflow version is not in draft status'),
    );

    const result = await tool.execute({
      coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Workflow version is not in draft status');
  });
});
