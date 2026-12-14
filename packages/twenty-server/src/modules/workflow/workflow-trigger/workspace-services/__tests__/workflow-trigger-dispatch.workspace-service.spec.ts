import { Test } from '@nestjs/testing';

import { isDefined } from 'twenty-shared/utils';

import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import {
  MessageQueueException,
  MessageQueueExceptionCode,
} from 'src/engine/core-modules/message-queue/message-queue.exception';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { CoreWorkflowTriggerService } from 'src/engine/core-modules/workflow/services/core-workflow-trigger.service';
import { CoreWorkflowRunnerService } from 'src/modules/workflow/workflow-runner/services/core-workflow-runner.service';
import { type WorkflowTriggerJobToEnqueue } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger-job-to-enqueue.type';
import { WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';

const WORKSPACE_ID = 'workspace-id';

const buildJob = ({
  recordId,
  applicationUniversalIdentifier,
}: {
  recordId: string;
  applicationUniversalIdentifier?: string;
}): WorkflowTriggerJobToEnqueue => ({
  jobData: {
    workspaceId: WORKSPACE_ID,
    workflowId: 'workflow-id',
    coreWorkflowVersionId: 'workflow-version-id',
    payload: { recordId },
  },
  jobScope: isDefined(applicationUniversalIdentifier)
    ? { workspaceId: WORKSPACE_ID, applicationUniversalIdentifier }
    : { workspaceId: WORKSPACE_ID, isWorkspaceJob: true },
});

const buildMemoryLimitException = () =>
  new MessageQueueException(
    'Job memory limit reached',
    MessageQueueExceptionCode.JOB_QUEUE_MEMORY_LIMIT_REACHED,
    { requestedBytes: 10, availableBytes: 0, refusedGroupKeys: [] },
  );

describe('WorkflowTriggerDispatchWorkspaceService', () => {
  let add: jest.Mock;
  let bulkAdd: jest.Mock;
  let createFailedRun: jest.Mock;
  let service: WorkflowTriggerDispatchWorkspaceService;

  beforeEach(async () => {
    add = jest.fn().mockResolvedValue('job-id');
    bulkAdd = jest.fn().mockResolvedValue({ jobs: [], availableBytes: null });
    createFailedRun = jest.fn().mockResolvedValue(undefined);

    const module = await Test.createTestingModule({
      providers: [
        WorkflowTriggerDispatchWorkspaceService,
        {
          provide: getQueueToken(MessageQueue.workflowQueue),
          useValue: { add, bulkAdd },
        },
        {
          provide: CoreWorkflowRunnerService,
          useValue: { createFailedRun },
        },
        {
          provide: CoreWorkflowTriggerService,
          useValue: {
            findCoreWorkflowById: jest
              .fn()
              .mockResolvedValue({ id: 'workflow-id', name: 'Workflow' }),
          },
        },
        {
          provide: ExceptionHandlerService,
          useValue: { captureExceptions: jest.fn() },
        },
      ],
    }).compile();

    service = module.get(WorkflowTriggerDispatchWorkspaceService);
  });

  describe('enqueueTriggersOrFailRuns', () => {
    it('should enqueue every trigger in a single bulk add with its own scope', async () => {
      await service.enqueueTriggersOrFailRuns({
        jobs: [
          buildJob({ recordId: 'record-1' }),
          buildJob({
            recordId: 'record-2',
            applicationUniversalIdentifier: 'application-universal-id',
          }),
        ],
        jobSettings: { retryLimit: 3 },
      });

      expect(bulkAdd).toHaveBeenCalledTimes(1);
      expect(bulkAdd).toHaveBeenCalledWith(
        'WorkflowTriggerJob',
        [
          {
            data: expect.objectContaining({
              payload: { recordId: 'record-1' },
            }),
            workspaceId: WORKSPACE_ID,
            isWorkspaceJob: true,
          },
          {
            data: expect.objectContaining({
              payload: { recordId: 'record-2' },
            }),
            workspaceId: WORKSPACE_ID,
            applicationUniversalIdentifier: 'application-universal-id',
          },
        ],
        { retryLimit: 3 },
      );
      expect(add).not.toHaveBeenCalled();
      expect(createFailedRun).not.toHaveBeenCalled();
    });

    it('should not touch the queue when there is nothing to enqueue', async () => {
      await service.enqueueTriggersOrFailRuns({
        jobs: [],
        jobSettings: { retryLimit: 3 },
      });

      expect(bulkAdd).not.toHaveBeenCalled();
      expect(add).not.toHaveBeenCalled();
    });

    it('should start the triggers that fit and fail a run for each refused one when the bulk is refused', async () => {
      bulkAdd.mockRejectedValue(buildMemoryLimitException());
      add
        .mockResolvedValueOnce('job-id')
        .mockRejectedValueOnce(buildMemoryLimitException());

      await service.enqueueTriggersOrFailRuns({
        jobs: [
          buildJob({ recordId: 'record-1' }),
          buildJob({ recordId: 'record-2' }),
        ],
        jobSettings: { retryLimit: 3 },
      });

      expect(add).toHaveBeenCalledTimes(2);
      expect(add).toHaveBeenCalledWith(
        'WorkflowTriggerJob',
        expect.objectContaining({ payload: { recordId: 'record-1' } }),
        { retryLimit: 3, workspaceId: WORKSPACE_ID, isWorkspaceJob: true },
      );
      expect(createFailedRun).toHaveBeenCalledTimes(1);
      expect(createFailedRun).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: { recordId: 'record-2' },
          error: expect.stringContaining('queue memory limit reached'),
        }),
      );
    });

    it('should propagate errors that are not queue refusals', async () => {
      bulkAdd.mockRejectedValue(new Error('Redis unavailable'));

      await expect(
        service.enqueueTriggersOrFailRuns({
          jobs: [buildJob({ recordId: 'record-1' })],
          jobSettings: { retryLimit: 3 },
        }),
      ).rejects.toThrow('Redis unavailable');

      expect(add).not.toHaveBeenCalled();
      expect(createFailedRun).not.toHaveBeenCalled();
    });
  });
});
