import { type WorkspaceUpgradeStep } from 'src/engine/core-modules/upgrade/services/upgrade-sequence-reader.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import {
  type IntegrationTestContext,
  createUpgradeSequenceRunnerIntegrationTestModule,
  DEFAULT_OPTIONS,
  makeFastInstance,
  makeWorkspace,
  migrationRecordToKey,
  resetSeedSequenceCounter,
  restoreUpgradeMigrations,
  seedInstanceMigration,
  seedWorkspaceMigration,
  setMockActiveWorkspaceIds,
  snapshotUpgradeMigrations,
  testGetExecutedMigrationsInOrder,
  WS_3,
  WS_4,
} from 'test/integration/upgrade/utils/upgrade-sequence-runner-integration-test.util';

const JOBS_OPTIONS = { ...DEFAULT_OPTIONS, jobs: 2 };

const makeWorkspaceRunning = (
  name: string,
  runOnWorkspace: WorkspaceUpgradeStep['command']['runOnWorkspace'],
): WorkspaceUpgradeStep => ({
  ...makeWorkspace(name),
  command: { runOnWorkspace },
});

const createDeferred = () => {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
};

describe('UpgradeSequenceRunnerService — concurrent jobs (integration)', () => {
  let context: IntegrationTestContext;
  let savedUpgradeMigrations: Awaited<
    ReturnType<typeof snapshotUpgradeMigrations>
  >;

  beforeAll(async () => {
    context = await createUpgradeSequenceRunnerIntegrationTestModule({
      useRealWorkspaceIterator: true,
    });
    savedUpgradeMigrations = await snapshotUpgradeMigrations(
      context.dataSource,
    );
  }, 30000);

  afterAll(async () => {
    await restoreUpgradeMigrations(context.dataSource, savedUpgradeMigrations);
    await context.module.close();
    await context.dataSource.destroy();
  }, 15000);

  beforeEach(async () => {
    jest.restoreAllMocks();
    await context.dataSource.query('DELETE FROM core."upgradeMigration"');
    resetSeedSequenceCounter();
    setMockActiveWorkspaceIds([WS_3, WS_4]);
    await seedInstanceMigration(context.dataSource, {
      name: 'initial',
      status: 'completed',
      workspaceIds: [WS_3, WS_4],
    });
  });

  it('runs workspaces in parallel and holds the instance step until both finish', async () => {
    const firstWorkspaceReachedWc1 = createDeferred();
    let wc0Calls = 0;
    let completedWc1CountWhenIc1Ran: number | undefined;

    const sequence = [
      makeFastInstance('initial'),
      // The second workspace waits inside Wc0 for the first one to reach Wc1: a serial run never gets there.
      makeWorkspaceRunning('Wc0', async () => {
        wc0Calls++;
        if (wc0Calls === 2) {
          await firstWorkspaceReachedWc1.promise;
        }
      }),
      makeWorkspaceRunning('Wc1', async () => {
        firstWorkspaceReachedWc1.resolve();
      }),
      {
        ...makeFastInstance('Ic1'),
        command: {
          up: async () => {
            const [{ count }] = await context.dataSource.query(
              `SELECT count(*)::int AS count FROM core."upgradeMigration" WHERE name = 'Wc1' AND status = 'completed'`,
            );

            completedWc1CountWhenIc1Ran = count;
          },
          down: async () => {},
        },
      },
    ];

    const report = await context.runner.run({
      sequence,
      options: JOBS_OPTIONS,
    });

    expect(report).toEqual({ totalSuccesses: 2, totalFailures: 0 });
    expect(completedWc1CountWhenIc1Ran).toBe(2);
  });

  it('runs a command alone until its first success', async () => {
    let inFlight = 0;
    let maxInFlight = 0;

    const sequence = [
      makeFastInstance('initial'),
      // Unique name: the runner remembers commands that already succeeded in this process.
      makeWorkspaceRunning('WcFirstSuccessGate', async () => {
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise((resolve) => setTimeout(resolve, 20));
        inFlight--;
      }),
    ];

    await context.runner.run({ sequence, options: JOBS_OPTIONS });

    expect(maxInFlight).toBe(1);
  });

  it('records each workspace result and skips the instance step on a failure', async () => {
    const ic1Up = jest.fn(async () => {});

    const sequence = [
      makeFastInstance('initial'),
      makeWorkspaceRunning('Wc0', async ({ workspaceId }) => {
        if (workspaceId === WS_4) {
          throw new Error('Wc0 failed');
        }
      }),
      {
        ...makeFastInstance('Ic1'),
        command: { up: ic1Up, down: async () => {} },
      },
    ];

    const report = await context.runner.run({
      sequence,
      options: JOBS_OPTIONS,
    });

    expect(report).toEqual({ totalSuccesses: 1, totalFailures: 1 });
    expect(ic1Up).not.toHaveBeenCalled();

    const executedKeys = (
      await testGetExecutedMigrationsInOrder(context.dataSource)
    ).map(migrationRecordToKey);

    expect(executedKeys).toEqual(
      expect.arrayContaining([
        `Wc0:${WS_3}:completed:1`,
        `Wc0:${WS_4}:failed:1`,
      ]),
    );
  });

  it('waits for in-flight workspaces before surfacing a fatal error', async () => {
    const secondWorkspaceStarted = createDeferred();
    let secondWorkspaceFinished = false;

    await seedWorkspaceMigration(context.dataSource, {
      name: 'Wc0',
      status: 'completed',
      workspaceId: WS_3,
    });

    jest
      .spyOn(context.dataSource.getRepository(WorkspaceEntity), 'exists')
      .mockRejectedValue(new Error('Connection lost'));

    const sequence = [
      makeFastInstance('initial'),
      makeWorkspaceRunning('Wc0', async () => {
        secondWorkspaceStarted.resolve();
        await new Promise((resolve) => setTimeout(resolve, 50));
        secondWorkspaceFinished = true;
      }),
      makeWorkspaceRunning('Wc1', async ({ workspaceId }) => {
        if (workspaceId === WS_3) {
          await secondWorkspaceStarted.promise;
          throw new Error('Wc1 failed');
        }
      }),
    ];

    await expect(
      context.runner.run({ sequence, options: JOBS_OPTIONS }),
    ).rejects.toThrow('Connection lost');
    expect(secondWorkspaceFinished).toBe(true);
  });
});
