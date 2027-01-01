import { FieldActorSource } from 'twenty-shared/types';

import {
  MessageQueueException,
  MessageQueueExceptionCode,
} from 'src/engine/core-modules/message-queue/message-queue.exception';
import { WorkflowRunStatus } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import { RUN_WORKFLOW_JOB_NAME } from 'src/modules/workflow/workflow-runner/constants/run-workflow-job-name';
import { CoreWorkflowRunnerService } from 'src/modules/workflow/workflow-runner/services/core-workflow-runner.service';
import { WorkflowRunJobScopeWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run-job-scope.workspace-service';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const WORKSPACE_ID = 'workspace-id';

const RUN_AS = { authority: { type: 'application' }, limits: [] };

const WORKFLOWS = {
  'workflow-a': {
    id: 'workflow-a',
    applicationId: 'application-a',
  },
  'workflow-b': {
    id: 'workflow-b',
    applicationId: 'application-b',
  },
};

const buildService = ({
  triggerType,
  runAs = RUN_AS,
}: {
  triggerType: WorkflowTriggerType;
  runAs?: typeof RUN_AS | null;
}) => {
  const messageQueueService = { add: jest.fn() };
  const workflowRunWorkspaceService = {
    endWorkflowRun: jest.fn(),
    createCoreWorkflowRun: jest
      .fn()
      .mockImplementation(
        async ({ coreWorkflowId }: { coreWorkflowId: string }) =>
          `run-of-${coreWorkflowId}`,
      ),
  };
  const workspaceCacheService = {
    getOrRecompute: jest.fn().mockResolvedValue({
      flatApplicationMaps: {
        byId: {
          'application-a': {
            id: 'application-a',
            universalIdentifier: 'application-a-universal-id',
          },
          'application-b': {
            id: 'application-b',
            universalIdentifier: 'application-b-universal-id',
          },
        },
        idByUniversalIdentifier: {},
      },
      flatWorkflowMaps: {
        byUniversalIdentifier: WORKFLOWS,
        universalIdentifierById: {
          'workflow-a': 'workflow-a',
          'workflow-b': 'workflow-b',
        },
      },
    }),
  };

  const service = new CoreWorkflowRunnerService(
    {
      findCoreWorkflowById: jest
        .fn()
        .mockImplementation(
          async ({
            coreWorkflowId,
          }: {
            coreWorkflowId: keyof typeof WORKFLOWS;
          }) => ({
            ...WORKFLOWS[coreWorkflowId],
            workspaceWorkflowId: null,
            runAs,
            name: coreWorkflowId,
          }),
        ),
      findCoreVersionById: jest
        .fn()
        .mockImplementation(async (_workspaceId, versionId: string) => ({
          id: versionId,
          coreWorkflowId: versionId.replace('version-of-', ''),
          workflowId: null,
          triggers: [{ type: triggerType }],
          steps: [],
        })),
    } as never,
    workflowRunWorkspaceService as never,
    {
      getSubscriptionInactiveReason: jest.fn().mockResolvedValue(undefined),
    } as never,
    new WorkflowRunJobScopeWorkspaceService(
      workspaceCacheService as never,
      {} as never,
    ),
    messageQueueService as never,
  );

  const runBothWorkflows = async () => {
    for (const coreWorkflowId of Object.keys(WORKFLOWS)) {
      await service.run({
        workspaceId: WORKSPACE_ID,
        coreWorkflowVersionId: `version-of-${coreWorkflowId}`,
        payload: {},
        source: {
          source: FieldActorSource.MANUAL,
          name: 'Tim',
          workspaceMemberId: null,
          context: {},
        },
      });
    }
  };

  return { runBothWorkflows, messageQueueService, workflowRunWorkspaceService };
};

describe('CoreWorkflowRunnerService', () => {
  it.each([WorkflowTriggerType.MANUAL, WorkflowTriggerType.DATABASE_EVENT])(
    'enqueues each %s run right away, scoped to the application owning its workflow',
    async (triggerType) => {
      const {
        runBothWorkflows,
        messageQueueService,
        workflowRunWorkspaceService,
      } = buildService({ triggerType });

      await runBothWorkflows();

      expect(
        workflowRunWorkspaceService.createCoreWorkflowRun.mock.calls.map(
          ([{ status }]) => status,
        ),
      ).toEqual([WorkflowRunStatus.ENQUEUED, WorkflowRunStatus.ENQUEUED]);
      expect(messageQueueService.add.mock.calls).toEqual([
        [
          RUN_WORKFLOW_JOB_NAME,
          { workspaceId: WORKSPACE_ID, workflowRunId: 'run-of-workflow-a' },
          {
            id: 'run-of-workflow-a',
            doNotCheckDuplicatesBasedOnPrefix: true,
            workspaceId: WORKSPACE_ID,
            applicationUniversalIdentifier: 'application-a-universal-id',
            groupKey: 'workflow',
          },
        ],
        [
          RUN_WORKFLOW_JOB_NAME,
          { workspaceId: WORKSPACE_ID, workflowRunId: 'run-of-workflow-b' },
          {
            id: 'run-of-workflow-b',
            doNotCheckDuplicatesBasedOnPrefix: true,
            workspaceId: WORKSPACE_ID,
            applicationUniversalIdentifier: 'application-b-universal-id',
            groupKey: 'workflow',
          },
        ],
      ]);
    },
  );

  it('fails the run when the queue refuses its job', async () => {
    const {
      runBothWorkflows,
      messageQueueService,
      workflowRunWorkspaceService,
    } = buildService({ triggerType: WorkflowTriggerType.MANUAL });

    messageQueueService.add.mockRejectedValueOnce(
      new MessageQueueException(
        'Queue is full',
        MessageQueueExceptionCode.JOB_QUEUE_MEMORY_LIMIT_REACHED,
        { requestedBytes: 1, availableBytes: 0, refusedGroupKeys: [] },
      ),
    );

    await runBothWorkflows();

    expect(workflowRunWorkspaceService.endWorkflowRun.mock.calls).toEqual([
      [
        {
          workflowRunId: 'run-of-workflow-a',
          workspaceId: WORKSPACE_ID,
          status: WorkflowRunStatus.FAILED,
          error: 'Queue is full',
        },
      ],
    ]);
  });

  it('refuses to run a workflow that does not say who it runs as', async () => {
    const {
      runBothWorkflows,
      messageQueueService,
      workflowRunWorkspaceService,
    } = buildService({
      triggerType: WorkflowTriggerType.DATABASE_EVENT,
      runAs: null,
    });

    await runBothWorkflows();

    expect(messageQueueService.add).not.toHaveBeenCalled();
    expect(
      workflowRunWorkspaceService.createCoreWorkflowRun.mock.calls.map(
        ([{ status, error }]) => ({ status, error }),
      ),
    ).toEqual(
      Array(2).fill({
        status: WorkflowRunStatus.FAILED,
        error: 'This workflow does not say who it runs as',
      }),
    );
  });
});
