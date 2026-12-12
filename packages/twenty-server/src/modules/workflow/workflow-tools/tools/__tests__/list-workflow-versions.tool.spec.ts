import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { ListWorkflowVersionsTool } from 'src/modules/workflow/workflow-tools/tools/list-workflow-versions.tool';
import { buildWorkflowToolExecutor } from 'src/modules/workflow/workflow-tools/tools/__tests__/utils/build-workflow-tool-executor.util';

const CORE_WORKFLOW_ID = 'b3b8a4f0-0000-4000-8000-000000000000';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: 'workspace-id' },
} as WorkspaceAuthContext;

const buildTool = () => {
  const coreWorkflowVersionListService = {
    findManyByCoreWorkflowId: jest.fn().mockResolvedValue([
      {
        id: 'version-1',
        label: 'v1',
        status: WorkflowVersionStatus.ACTIVE,
        steps: [{ id: 'step' }],
        createdAt: 'created',
        updatedAt: 'updated',
      },
    ]),
  };

  const tool = buildWorkflowToolExecutor({
    tool: new ListWorkflowVersionsTool(coreWorkflowVersionListService as never),
    context: { workspaceId: 'workspace-id', authContext: AUTH_CONTEXT },
  });

  return { tool, coreWorkflowVersionListService };
};

describe('ListWorkflowVersionsTool', () => {
  it('should list the versions without their steps', async () => {
    const { tool } = buildTool();

    const result = await tool.execute({ coreWorkflowId: CORE_WORKFLOW_ID });

    expect(result.success).toBe(true);
    expect(result.result).toEqual({
      workflowVersions: [
        {
          coreWorkflowVersionId: 'version-1',
          name: 'v1',
          status: WorkflowVersionStatus.ACTIVE,
          createdAt: 'created',
          updatedAt: 'updated',
        },
      ],
    });
  });

  it('should report not found when the workflow has no visible version', async () => {
    const { tool, coreWorkflowVersionListService } = buildTool();

    coreWorkflowVersionListService.findManyByCoreWorkflowId.mockResolvedValue(
      [],
    );

    const result = await tool.execute({ coreWorkflowId: CORE_WORKFLOW_ID });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Workflow not found');
  });
});
