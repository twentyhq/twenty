import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkflowVersionStatus as CoreWorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { UpdateWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/update-workflow.tool';
import { buildWorkflowToolExecutor } from 'src/modules/workflow/workflow-tools/tools/__tests__/utils/build-workflow-tool-executor.util';

const CORE_WORKFLOW_ID = 'b3b8a4f0-0000-4000-8000-000000000000';
const ACTIVE_VERSION_ID = 'b3b8a4f0-0000-4000-8000-000000000001';
const DRAFT_VERSION_ID = 'b3b8a4f0-0000-4000-8000-000000000002';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: 'workspace-id' },
} as WorkspaceAuthContext;

const buildTool = () => {
  const coreWorkflowListService = {
    findOneById: jest.fn().mockResolvedValue({
      id: CORE_WORKFLOW_ID,
      name: 'Renamed',
      isPrivate: false,
    }),
  };
  const coreWorkflowMutationService = {
    updateWorkflow: jest.fn().mockResolvedValue(undefined),
  };

  const coreWorkflowVersionListService = {
    findManyByCoreWorkflowId: jest.fn().mockResolvedValue([
      { id: ACTIVE_VERSION_ID, status: CoreWorkflowVersionStatus.ACTIVE },
      { id: DRAFT_VERSION_ID, status: CoreWorkflowVersionStatus.DRAFT },
    ]),
    findOneByCoreWorkflowVersionId: jest
      .fn()
      .mockResolvedValue({ coreWorkflowId: CORE_WORKFLOW_ID }),
  };
  const coreWorkflowLifecycleService = {
    activateCoreWorkflowVersion: jest.fn().mockResolvedValue(true),
    deactivateCoreWorkflowVersion: jest.fn().mockResolvedValue(true),
  };

  const updateWorkflowTool = new UpdateWorkflowTool(
    coreWorkflowListService as never,
    coreWorkflowMutationService as never,
    coreWorkflowVersionListService as never,
    coreWorkflowLifecycleService as never,
  );

  const tool = buildWorkflowToolExecutor({
    tool: updateWorkflowTool,
    context: { workspaceId: 'workspace-id', authContext: AUTH_CONTEXT },
  });

  return {
    tool,
    updateWorkflowTool,
    coreWorkflowMutationService,
    coreWorkflowLifecycleService,
  };
};

describe('UpdateWorkflowTool', () => {
  it('should rename the workflow and return it', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    const result = await tool.execute({
      coreWorkflowId: CORE_WORKFLOW_ID,
      name: 'Renamed',
    });

    expect(coreWorkflowMutationService.updateWorkflow).toHaveBeenCalledTimes(1);

    expect(coreWorkflowMutationService.updateWorkflow).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      authContext: AUTH_CONTEXT,
      coreWorkflowId: CORE_WORKFLOW_ID,
      name: 'Renamed',
      isPrivate: undefined,
    });
    expect(result.success).toBe(true);
    expect(result.result).toEqual({
      coreWorkflowId: CORE_WORKFLOW_ID,
      name: 'Renamed',
      isPrivate: false,
    });
  });

  it('should require a name, isPrivate or status', () => {
    const { updateWorkflowTool } = buildTool();

    expect(
      updateWorkflowTool.inputSchema.safeParse({
        coreWorkflowId: CORE_WORKFLOW_ID,
      }).success,
    ).toBe(false);
  });

  it('should return a failure result when the update throws', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    coreWorkflowMutationService.updateWorkflow.mockRejectedValue(
      new Error('Workflow not found'),
    );

    const result = await tool.execute({
      coreWorkflowId: CORE_WORKFLOW_ID,
      isPrivate: true,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Workflow not found');
  });

  it('should activate the draft by default', async () => {
    const { tool, coreWorkflowLifecycleService, coreWorkflowMutationService } =
      buildTool();

    const result = await tool.execute({
      coreWorkflowId: CORE_WORKFLOW_ID,
      status: CoreWorkflowVersionStatus.ACTIVE,
    });

    expect(coreWorkflowMutationService.updateWorkflow).not.toHaveBeenCalled();
    expect(
      coreWorkflowLifecycleService.activateCoreWorkflowVersion,
    ).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      coreWorkflowVersionId: DRAFT_VERSION_ID,
    });
    expect(result.success).toBe(true);
    expect(result.result).toEqual(
      expect.objectContaining({
        status: CoreWorkflowVersionStatus.ACTIVE,
        coreWorkflowVersionId: DRAFT_VERSION_ID,
      }),
    );
  });

  it('should deactivate the active version by default', async () => {
    const { tool, coreWorkflowLifecycleService } = buildTool();

    const result = await tool.execute({
      coreWorkflowId: CORE_WORKFLOW_ID,
      status: CoreWorkflowVersionStatus.DEACTIVATED,
    });

    expect(
      coreWorkflowLifecycleService.deactivateCoreWorkflowVersion,
    ).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      coreWorkflowVersionId: ACTIVE_VERSION_ID,
    });
    expect(result.success).toBe(true);
  });

  it('should leave a version already in the asked status as it is', async () => {
    const { tool, coreWorkflowLifecycleService } = buildTool();

    const result = await tool.execute({
      coreWorkflowId: CORE_WORKFLOW_ID,
      status: CoreWorkflowVersionStatus.ACTIVE,
      coreWorkflowVersionId: ACTIVE_VERSION_ID,
    });

    expect(
      coreWorkflowLifecycleService.activateCoreWorkflowVersion,
    ).not.toHaveBeenCalled();
    expect(result.success).toBe(true);
    expect(result.message).toContain('already ACTIVE');
  });

  it('should refuse a version id without status', () => {
    const { updateWorkflowTool } = buildTool();

    expect(
      updateWorkflowTool.inputSchema.safeParse({
        coreWorkflowId: CORE_WORKFLOW_ID,
        name: 'Renamed',
        coreWorkflowVersionId: ACTIVE_VERSION_ID,
      }).success,
    ).toBe(false);
  });
});
