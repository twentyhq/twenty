import { Logger } from '@nestjs/common';

import { type DataSource, type Repository } from 'typeorm';

import { type CommandShutdownService } from 'src/database/commands/command-runners/command-shutdown.service';
import {
  type WorkspaceIteratorContext,
  WorkspaceIteratorService,
} from 'src/database/commands/command-runners/workspace-iterator.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const flushPromises = () => new Promise((resolve) => setImmediate(resolve));

const createDeferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
};

const createIterator = ({
  isShutdownRequested = () => false,
  evictWorkspaceFromLocalCache = async (_workspaceId: string) => undefined,
}: {
  isShutdownRequested?: () => boolean;
  evictWorkspaceFromLocalCache?: (workspaceId: string) => Promise<void>;
} = {}) =>
  new WorkspaceIteratorService(
    {
      findOne: async ({ where }: { where: { id: string } }) => ({
        id: where.id,
        databaseSchema: `workspace_${where.id}`,
      }),
      exists: async () => true,
    } as unknown as Repository<WorkspaceEntity>,
    {} as DataSource,
    {
      executeInWorkspaceContext: (fn: () => Promise<void>) => fn(),
    } as unknown as WorkspaceOrmManager,
    { isShutdownRequested } as unknown as CommandShutdownService,
    { evictWorkspaceFromLocalCache } as unknown as WorkspaceCacheService,
  );

describe('WorkspaceIteratorService', () => {
  beforeEach(() => {
    jest.useRealTimers();
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('runs one workspace at a time as worker 1 by default', async () => {
    const started: Array<[string, number]> = [];
    let inFlight = 0;
    let maxInFlight = 0;

    await createIterator().iterate({
      workspaceIds: ['a', 'b', 'c'],
      callback: async ({ workspaceId, workerId }) => {
        started.push([workspaceId, workerId]);
        maxInFlight = Math.max(maxInFlight, ++inFlight);
        await flushPromises();
        inFlight--;
      },
    });

    expect(started).toEqual([
      ['a', 1],
      ['b', 1],
      ['c', 1],
    ]);
    expect(maxInFlight).toBe(1);
  });

  it('processes every workspace once, never running more than maxWorkers or sharing a worker id', async () => {
    const workspaceIds = Array.from({ length: 10 }, (_, index) => `ws${index}`);
    const processed: string[] = [];
    const busyWorkerIds = new Set<number>();
    let maxInFlight = 0;

    const report = await createIterator().iterate({
      workspaceIds,
      maxWorkers: 3,
      callback: async ({ workspaceId, workerId }: WorkspaceIteratorContext) => {
        expect(busyWorkerIds.has(workerId)).toBe(false);
        expect([1, 2, 3]).toContain(workerId);
        busyWorkerIds.add(workerId);
        maxInFlight = Math.max(maxInFlight, busyWorkerIds.size);
        await flushPromises();
        busyWorkerIds.delete(workerId);
        processed.push(workspaceId);
      },
    });

    expect([...processed].sort()).toEqual([...workspaceIds].sort());
    expect(report.success).toHaveLength(10);
    expect(maxInFlight).toBe(3);
  });

  it('gives a freed worker the next workspace while a slow one is still running', async () => {
    const slowWorkspace = createDeferred();
    const started: Array<[string, number]> = [];

    const iteration = createIterator().iterate({
      workspaceIds: ['slow', 'a', 'b', 'c'],
      maxWorkers: 2,
      callback: async ({ workspaceId, workerId }) => {
        started.push([workspaceId, workerId]);

        if (workspaceId === 'slow') {
          await slowWorkspace.promise;
        }
      },
    });

    await flushPromises();

    expect(started).toEqual([
      ['slow', 1],
      ['a', 2],
      ['b', 2],
      ['c', 2],
    ]);

    slowWorkspace.resolve();
    await iteration;
  });

  it('stops starting workspaces on shutdown and lets in-flight ones finish', async () => {
    let isShutdownRequested = false;

    const report = await createIterator({
      isShutdownRequested: () => isShutdownRequested,
    }).iterate({
      workspaceIds: ['a', 'b', 'c', 'd', 'e'],
      maxWorkers: 2,
      callback: async () => {
        await flushPromises();
        isShutdownRequested = true;
      },
    });

    expect(report.success.map(({ workspaceId }) => workspaceId).sort()).toEqual(
      ['a', 'b'],
    );
    expect(report.interrupted).toBe(true);
    expect(Logger.prototype.warn).toHaveBeenCalledWith(
      'Shutdown requested, stopping before workspace c. 3 workspace(s) left untouched.',
    );
  });

  it('records a failing workspace and keeps processing the others', async () => {
    const report = await createIterator().iterate({
      workspaceIds: ['a', 'b', 'c'],
      maxWorkers: 2,
      callback: async ({ workspaceId }) => {
        if (workspaceId === 'b') {
          throw new Error('boom');
        }
      },
    });

    expect(report.fail.map(({ workspaceId }) => workspaceId)).toEqual(['b']);
    expect(report.success.map(({ workspaceId }) => workspaceId).sort()).toEqual(
      ['a', 'c'],
    );
    expect(report.interrupted).toBe(false);
  });

  it('rethrows an unexpected error once in-flight workspaces settle and starts no new one', async () => {
    const started: string[] = [];
    const finished: string[] = [];

    await expect(
      createIterator({
        evictWorkspaceFromLocalCache: async (workspaceId) => {
          if (workspaceId === 'a') {
            throw new Error('cache down');
          }
        },
      }).iterate({
        workspaceIds: ['a', 'b', 'c', 'd'],
        maxWorkers: 2,
        callback: async ({ workspaceId }) => {
          started.push(workspaceId);
          await flushPromises();
          finished.push(workspaceId);
        },
      }),
    ).rejects.toThrow('cache down');

    expect(started.sort()).toEqual(['a', 'b']);
    expect(finished.sort()).toEqual(['a', 'b']);
    expect(Logger.prototype.warn).not.toHaveBeenCalledWith(
      expect.stringContaining('Shutdown requested'),
    );
  });

  it('rejects a maxWorkers that is not a positive integer', async () => {
    await expect(
      createIterator().iterate({
        workspaceIds: ['a'],
        maxWorkers: 0,
        callback: async () => undefined,
      }),
    ).rejects.toThrow('Maximum concurrency must be a positive integer');
  });
});
