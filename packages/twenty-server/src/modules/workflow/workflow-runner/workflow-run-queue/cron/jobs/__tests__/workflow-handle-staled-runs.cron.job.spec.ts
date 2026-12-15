import { Test } from '@nestjs/testing';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';

import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import {
  MAX_CONCURRENT_WORKSPACE_CHECKS,
  WorkflowHandleStaledRunsCronJob,
} from 'src/modules/workflow/workflow-runner/workflow-run-queue/cron/jobs/workflow-handle-staled-runs.cron.job';
import { WorkflowHandleStaledRunsJob } from 'src/modules/workflow/workflow-runner/workflow-run-queue/jobs/workflow-handle-staled-runs.job';
import { getStuckRunningRunsMonitorCacheKey } from 'src/modules/workflow/workflow-runner/workflow-run-queue/utils/get-stuck-running-runs-monitor-cache-key.util';

const buildWorkspaceId = (index: number) =>
  `20202020-0000-4000-8000-${index.toString().padStart(12, '0')}`;

const buildCronJob = async ({
  activeWorkspaceCount,
  flaggedWorkspaceIds = [],
  query,
}: {
  activeWorkspaceCount: number;
  flaggedWorkspaceIds?: string[];
  query: (sql: string) => Promise<unknown[]>;
}) => {
  const coreDataSource = { query: jest.fn(query) };
  const messageQueueService = { add: jest.fn() };
  const flaggedCacheKeys = new Set(
    flaggedWorkspaceIds.map(getStuckRunningRunsMonitorCacheKey),
  );

  const module = await Test.createTestingModule({
    providers: [
      WorkflowHandleStaledRunsCronJob,
      { provide: getDataSourceToken(), useValue: coreDataSource },
      {
        provide: getRepositoryToken(WorkspaceEntity),
        useValue: {
          find: jest.fn().mockResolvedValue(
            Array.from({ length: activeWorkspaceCount }, (_, index) => ({
              id: buildWorkspaceId(index),
            })),
          ),
        },
      },
      {
        provide: getQueueToken(MessageQueue.workflowQueue),
        useValue: messageQueueService,
      },
      {
        provide: ExceptionHandlerService,
        useValue: { captureExceptions: jest.fn() },
      },
      {
        provide: CacheStorageNamespace.ModuleWorkflow,
        useValue: {
          get: jest.fn(async (key: string) =>
            flaggedCacheKeys.has(key)
              ? { 'flagged-run-id': 'flagged' }
              : undefined,
          ),
          set: jest.fn(),
        },
      },
    ],
  }).compile();

  return {
    cronJob: module.get(WorkflowHandleStaledRunsCronJob),
    coreDataSource,
    messageQueueService,
  };
};

describe('WorkflowHandleStaledRunsCronJob', () => {
  beforeEach(() => {
    jest.useRealTimers();
  });

  it('caps concurrent workspace checks so the core pool is not saturated', async () => {
    let inFlightQueryCount = 0;
    let maxInFlightQueryCount = 0;

    const { cronJob, coreDataSource } = await buildCronJob({
      activeWorkspaceCount: 200,
      query: async () => {
        inFlightQueryCount++;
        maxInFlightQueryCount = Math.max(
          maxInFlightQueryCount,
          inFlightQueryCount,
        );
        await new Promise((resolve) => setImmediate(resolve));
        inFlightQueryCount--;

        return [];
      },
    });

    await cronJob.handle();

    expect(coreDataSource.query).toHaveBeenCalledTimes(20);
    expect(maxInFlightQueryCount).toBe(MAX_CONCURRENT_WORKSPACE_CHECKS);
  });

  it('enqueues flagged workspaces without probing them, and probed workspaces that have a matching run', async () => {
    // With no stored partition the cron checks indexes 0, 10 and 20.
    const flaggedWorkspaceId = buildWorkspaceId(0);
    const workspaceIdWithStuckRun = buildWorkspaceId(10);

    const { cronJob, coreDataSource, messageQueueService } = await buildCronJob(
      {
        activeWorkspaceCount: 30,
        flaggedWorkspaceIds: [flaggedWorkspaceId],
        query: async (sql) =>
          sql.includes(getWorkspaceSchemaName(workspaceIdWithStuckRun))
            ? [{ '?column?': 1 }]
            : [],
      },
    );

    await cronJob.handle();

    expect(coreDataSource.query).toHaveBeenCalledTimes(2);
    expect(coreDataSource.query).not.toHaveBeenCalledWith(
      expect.stringContaining(getWorkspaceSchemaName(flaggedWorkspaceId)),
      expect.anything(),
    );
    expect(messageQueueService.add).toHaveBeenCalledTimes(2);
    expect(messageQueueService.add).toHaveBeenCalledWith(
      WorkflowHandleStaledRunsJob.name,
      { workspaceId: flaggedWorkspaceId },
      expect.anything(),
    );
    expect(messageQueueService.add).toHaveBeenCalledWith(
      WorkflowHandleStaledRunsJob.name,
      { workspaceId: workspaceIdWithStuckRun },
      expect.anything(),
    );
  });
});
