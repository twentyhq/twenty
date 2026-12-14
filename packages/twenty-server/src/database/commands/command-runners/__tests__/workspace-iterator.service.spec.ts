import { Logger } from '@nestjs/common';

import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';

const WORKSPACE_IDS = ['w1', 'w2', 'w3', 'w4', 'w5'];

const buildIterator = (isShutdownRequested: () => boolean = () => false) =>
  new WorkspaceIteratorService(
    {
      findOne: jest.fn(async ({ where }) => ({
        id: where.id,
        databaseSchema: 'schema',
      })),
      exists: jest.fn().mockResolvedValue(true),
    } as never,
    {} as never,
    { executeInWorkspaceContext: jest.fn((callback) => callback()) } as never,
    { isShutdownRequested } as never,
    { evictWorkspaceFromLocalCache: jest.fn() } as never,
  );

describe('WorkspaceIteratorService concurrency', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([1, 2, 10])(
    'processes every workspace with at most %i in flight',
    async (concurrency) => {
      let inFlight = 0;
      let maxInFlight = 0;

      const report = await buildIterator().iterate({
        workspaceIds: WORKSPACE_IDS,
        concurrency,
        callback: async () => {
          inFlight++;
          maxInFlight = Math.max(maxInFlight, inFlight);
          await Promise.resolve();
          await Promise.resolve();
          inFlight--;
        },
      });

      expect(
        report.success.map(({ workspaceId }) => workspaceId).sort(),
      ).toEqual(WORKSPACE_IDS);
      expect(maxInFlight).toBe(Math.min(concurrency, WORKSPACE_IDS.length));
    },
  );

  it('stops starting workspaces once shutdown is requested', async () => {
    let started = 0;

    const report = await buildIterator(() => started >= 2).iterate({
      workspaceIds: WORKSPACE_IDS,
      concurrency: 2,
      callback: async () => {
        started++;
      },
    });

    expect(report.success).toHaveLength(2);
    expect(report.interrupted).toBe(true);
  });
});
