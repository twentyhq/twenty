import { Logger } from '@nestjs/common';

import { type DataSource, type Repository } from 'typeorm';

import { type CommandShutdownService } from 'src/database/commands/command-runners/command-shutdown.service';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const createDeferred = () => {
  let resolve: () => void = () => {};
  let reject: (error: Error) => void = () => {};
  const promise = new Promise<void>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });

  return { promise, resolve, reject };
};

describe('WorkspaceIteratorService waiting before each workspace', () => {
  let iterator: WorkspaceIteratorService;

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

    iterator = new WorkspaceIteratorService(
      {
        findOne: async ({ where }: { where: { id: string } }) => ({
          id: where.id,
          databaseSchema: `workspace_${where.id}`,
        }),
        exists: async () => true,
      } as unknown as Repository<WorkspaceEntity>,
      {} as DataSource,
      {
        executeInWorkspaceContext: async (callback: () => Promise<void>) =>
          callback(),
      } as unknown as WorkspaceOrmManager,
      { isShutdownRequested: () => false } as unknown as CommandShutdownService,
      {
        evictWorkspaceFromLocalCache: async () => undefined,
      } as unknown as WorkspaceCacheService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('starts no workspace until the wait is over', async () => {
    const gate = createDeferred();
    const startedWorkspaceIds: string[] = [];

    const iteration = iterator.iterate({
      workspaceIds: ['ws1', 'ws2', 'ws3'],
      maxWorkers: 2,
      waitUntilWorkspaceCanStart: () => gate.promise,
      callback: async ({ workspaceId }) => {
        startedWorkspaceIds.push(workspaceId);
      },
    });

    await jest.advanceTimersByTimeAsync(0);
    expect(startedWorkspaceIds).toEqual([]);

    gate.resolve();
    const report = await iteration;

    expect(startedWorkspaceIds).toEqual(['ws1', 'ws2', 'ws3']);
    expect(report.success).toHaveLength(3);
  });

  it('lets running workspaces finish, starts no other one and throws once when the wait fails', async () => {
    const gate = createDeferred();
    const runningWorkspace = createDeferred();
    const startedWorkspaceIds: string[] = [];
    let isFirstWait = true;
    let hasRunningWorkspaceFinished = false;

    const iteration = iterator.iterate({
      workspaceIds: ['ws1', 'ws2', 'ws3', 'ws4'],
      maxWorkers: 3,
      waitUntilWorkspaceCanStart: async () => {
        if (isFirstWait) {
          isFirstWait = false;

          return;
        }

        await gate.promise;
      },
      callback: async ({ workspaceId }) => {
        startedWorkspaceIds.push(workspaceId);
        await runningWorkspace.promise;
        hasRunningWorkspaceFinished = true;
      },
    });
    const failure = expect(iteration).rejects.toThrow(
      'database did not recover',
    );

    await jest.advanceTimersByTimeAsync(0);
    gate.reject(new Error('database did not recover'));
    await jest.advanceTimersByTimeAsync(0);
    runningWorkspace.resolve();

    await failure;
    expect(startedWorkspaceIds).toEqual(['ws1']);
    expect(hasRunningWorkspaceFinished).toBe(true);
    expect(Logger.prototype.error).not.toHaveBeenCalled();
  });
});
