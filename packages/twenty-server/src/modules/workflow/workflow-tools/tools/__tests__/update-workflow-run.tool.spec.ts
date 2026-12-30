import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkflowRunStatus } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import {
  WorkflowRunException,
  WorkflowRunExceptionCode,
} from 'src/modules/workflow/workflow-runner/exceptions/workflow-run.exception';
import { UpdateWorkflowRunTool } from 'src/modules/workflow/workflow-tools/tools/update-workflow-run.tool';
import { buildWorkflowToolExecutor } from 'src/modules/workflow/workflow-tools/tools/__tests__/utils/build-workflow-tool-executor.util';

const WORKFLOW_RUN_ID = 'b3b8a4f0-0000-4000-8000-000000000002';
const STEP_ID = 'b3b8a4f0-0000-4000-8000-000000000003';
const AUTH_CONTEXT = {
  type: 'user',
  userSessionVariant: 'standard',
  workspace: { id: 'workspace-id' },
} as WorkspaceAuthContext;
const CONTEXT = { workspaceId: 'workspace-id', authContext: AUTH_CONTEXT };

const buildServices = (status: WorkflowRunStatus) => ({
  coreWorkflowRunAccessWorkspaceService: {
    assertWorkflowRunIsRunnableOrThrow: jest.fn().mockResolvedValue(undefined),
  },
  workflowRunWorkspaceService: {
    getWorkflowRunOrFail: jest
      .fn()
      .mockResolvedValue({ id: WORKFLOW_RUN_ID, status }),
  },
  workflowRunnerWorkspaceService: {
    stopWorkflowRun: jest.fn().mockResolvedValue({
      id: WORKFLOW_RUN_ID,
      status: WorkflowRunStatus.STOPPED,
    }),
    retryWorkflowRun: jest.fn().mockResolvedValue({
      id: WORKFLOW_RUN_ID,
      status: WorkflowRunStatus.RUNNING,
    }),
    submitFormStep: jest.fn().mockResolvedValue(undefined),
  },
});

describe('UpdateWorkflowRunTool STOP', () => {
  const buildTool = () => {
    const services = buildServices(WorkflowRunStatus.RUNNING);

    return {
      ...services,
      tool: buildWorkflowToolExecutor({
        tool: new UpdateWorkflowRunTool(
          services.coreWorkflowRunAccessWorkspaceService as never,
          services.workflowRunWorkspaceService as never,
          services.workflowRunnerWorkspaceService as never,
        ),
        context: CONTEXT,
      }),
    };
  };

  it('should stop a run the caller may act on', async () => {
    const {
      tool,
      coreWorkflowRunAccessWorkspaceService,
      workflowRunnerWorkspaceService,
    } = buildTool();

    const result = await tool.execute({
      workflowRunId: WORKFLOW_RUN_ID,
      action: 'STOP',
    });

    expect(
      coreWorkflowRunAccessWorkspaceService.assertWorkflowRunIsRunnableOrThrow,
    ).toHaveBeenCalledTimes(1);
    expect(
      coreWorkflowRunAccessWorkspaceService.assertWorkflowRunIsRunnableOrThrow,
    ).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      workflowRunId: WORKFLOW_RUN_ID,
      authContext: AUTH_CONTEXT,
    });
    expect(
      workflowRunnerWorkspaceService.stopWorkflowRun,
    ).toHaveBeenCalledTimes(1);
    expect(workflowRunnerWorkspaceService.stopWorkflowRun).toHaveBeenCalledWith(
      'workspace-id',
      WORKFLOW_RUN_ID,
    );
    expect(result.success).toBe(true);
    expect(result.result).toEqual({
      workflowRunId: WORKFLOW_RUN_ID,
      status: WorkflowRunStatus.STOPPED,
    });
  });

  it('should not stop a run hidden from the caller', async () => {
    const {
      tool,
      coreWorkflowRunAccessWorkspaceService,
      workflowRunnerWorkspaceService,
    } = buildTool();

    coreWorkflowRunAccessWorkspaceService.assertWorkflowRunIsRunnableOrThrow.mockRejectedValue(
      new WorkflowRunException(
        'Workflow run not found',
        WorkflowRunExceptionCode.WORKFLOW_RUN_NOT_FOUND,
      ),
    );

    const result = await tool.execute({
      workflowRunId: WORKFLOW_RUN_ID,
      action: 'STOP',
    });

    expect(
      workflowRunnerWorkspaceService.stopWorkflowRun,
    ).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
    expect(result.error).toBe('Workflow run not found');
  });

  it('should not stop a run that had already stopped', async () => {
    const {
      tool,
      workflowRunWorkspaceService,
      workflowRunnerWorkspaceService,
    } = buildTool();

    workflowRunWorkspaceService.getWorkflowRunOrFail.mockResolvedValue({
      id: WORKFLOW_RUN_ID,
      status: WorkflowRunStatus.STOPPED,
    });

    const result = await tool.execute({
      workflowRunId: WORKFLOW_RUN_ID,
      action: 'STOP',
    });

    expect(
      workflowRunnerWorkspaceService.stopWorkflowRun,
    ).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
    expect(result.message).toContain('STOPPED');
  });

  it('should fail when the run ended before it could be stopped', async () => {
    const { tool, workflowRunnerWorkspaceService } = buildTool();

    workflowRunnerWorkspaceService.stopWorkflowRun.mockResolvedValue({
      id: WORKFLOW_RUN_ID,
      status: WorkflowRunStatus.COMPLETED,
    });

    const result = await tool.execute({
      workflowRunId: WORKFLOW_RUN_ID,
      action: 'STOP',
    });

    expect(result.success).toBe(false);
    expect(result.message).toContain('COMPLETED');
  });
});

describe('UpdateWorkflowRunTool RETRY', () => {
  const buildTool = () => {
    const services = buildServices(WorkflowRunStatus.FAILED);

    return {
      ...services,
      tool: buildWorkflowToolExecutor({
        tool: new UpdateWorkflowRunTool(
          services.coreWorkflowRunAccessWorkspaceService as never,
          services.workflowRunWorkspaceService as never,
          services.workflowRunnerWorkspaceService as never,
        ),
        context: CONTEXT,
      }),
    };
  };

  it('should retry a failed run', async () => {
    const { tool, workflowRunnerWorkspaceService } = buildTool();

    const result = await tool.execute({
      workflowRunId: WORKFLOW_RUN_ID,
      action: 'RETRY',
    });

    expect(
      workflowRunnerWorkspaceService.retryWorkflowRun,
    ).toHaveBeenCalledTimes(1);
    expect(
      workflowRunnerWorkspaceService.retryWorkflowRun,
    ).toHaveBeenCalledWith('workspace-id', WORKFLOW_RUN_ID);
    expect(result.success).toBe(true);
  });

  it('should not retry a run that is already running', async () => {
    const {
      tool,
      workflowRunWorkspaceService,
      workflowRunnerWorkspaceService,
    } = buildTool();

    workflowRunWorkspaceService.getWorkflowRunOrFail.mockResolvedValue({
      id: WORKFLOW_RUN_ID,
      status: WorkflowRunStatus.RUNNING,
    });

    const result = await tool.execute({
      workflowRunId: WORKFLOW_RUN_ID,
      action: 'RETRY',
    });

    expect(
      workflowRunnerWorkspaceService.retryWorkflowRun,
    ).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
    expect(result.message).toContain('it is RUNNING');
  });

  it('should fail when the failed run has no step left to retry', async () => {
    const { tool, workflowRunnerWorkspaceService } = buildTool();

    workflowRunnerWorkspaceService.retryWorkflowRun.mockResolvedValue({
      id: WORKFLOW_RUN_ID,
      status: WorkflowRunStatus.FAILED,
    });

    const result = await tool.execute({
      workflowRunId: WORKFLOW_RUN_ID,
      action: 'RETRY',
    });

    expect(result.success).toBe(false);
    expect(result.message).toContain('only a FAILED run');
  });
});

describe('UpdateWorkflowRunTool SUBMIT_FORM', () => {
  const buildTool = () => {
    const services = buildServices(WorkflowRunStatus.RUNNING);

    return {
      ...services,
      tool: buildWorkflowToolExecutor({
        tool: new UpdateWorkflowRunTool(
          services.coreWorkflowRunAccessWorkspaceService as never,
          services.workflowRunWorkspaceService as never,
          services.workflowRunnerWorkspaceService as never,
        ),
        context: CONTEXT,
      }),
    };
  };

  const input = {
    workflowRunId: WORKFLOW_RUN_ID,
    stepId: STEP_ID,
    response: { email: 'jane@acme.com' },
  };
  const formInput = { ...input, action: 'SUBMIT_FORM' };

  it('should submit the form response', async () => {
    const { tool, workflowRunnerWorkspaceService } = buildTool();

    const result = await tool.execute(formInput);

    expect(workflowRunnerWorkspaceService.submitFormStep).toHaveBeenCalledTimes(
      1,
    );
    expect(workflowRunnerWorkspaceService.submitFormStep).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      ...input,
    });
    expect(result.success).toBe(true);
  });

  it('should return the runner error when the form no longer waits', async () => {
    const { tool, workflowRunnerWorkspaceService } = buildTool();

    workflowRunnerWorkspaceService.submitFormStep.mockRejectedValue(
      new Error('Form step is no longer waiting for an answer'),
    );

    const result = await tool.execute(formInput);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Form step is no longer waiting for an answer');
  });

  it('should refuse a form answered by an API key', async () => {
    const services = buildServices(WorkflowRunStatus.RUNNING);
    const tool = buildWorkflowToolExecutor({
      tool: new UpdateWorkflowRunTool(
        services.coreWorkflowRunAccessWorkspaceService as never,
        services.workflowRunWorkspaceService as never,
        services.workflowRunnerWorkspaceService as never,
      ),
      context: {
        workspaceId: 'workspace-id',
        authContext: {
          type: 'apiKey',
          workspace: { id: 'workspace-id' },
        } as WorkspaceAuthContext,
      },
    });

    const result = await tool.execute(formInput);

    expect(
      services.workflowRunnerWorkspaceService.submitFormStep,
    ).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
  });
});
