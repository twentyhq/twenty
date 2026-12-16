import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';

import { QueryFailedError } from 'typeorm';

import { CommandShutdownService } from 'src/database/commands/command-runners/command-shutdown.service';
import { UpgradeDatabaseMonitorService } from 'src/engine/core-modules/upgrade/services/upgrade-database-monitor.service';

const HEALTHY_ROW = {
  activeSessions: '3',
  lockWaiters: '0',
  connections: '20',
  maxConnections: 100,
  oldestTransactionSeconds: '1',
  walBytes: '0',
  maxReplicaLagSeconds: null,
};

const UNDER_PRESSURE_ROW = { ...HEALTHY_ROW, connections: '95' };

const SAMPLE_INTERVAL_MS = 10_000;

const WAITING_WORKSPACE = {
  workspaceId: '20202020-0000-4000-8000-000000000005',
  index: 4,
  total: 30,
};

const OTHER_WAITING_WORKSPACE = {
  workspaceId: '20202020-0000-4000-8000-000000000006',
  index: 5,
  total: 30,
};

const SAMPLE_TIMEOUT_ERROR = new QueryFailedError(
  'SELECT',
  [],
  Object.assign(new Error('canceling statement due to statement timeout'), {
    code: '57014',
  }),
);

const trackSettlement = (promise: Promise<void>) => {
  const settlement = { isSettled: false };

  void promise.then(
    () => (settlement.isSettled = true),
    () => (settlement.isSettled = true),
  );

  return settlement;
};

describe('UpgradeDatabaseMonitorService', () => {
  let nextSample: () => Promise<typeof HEALTHY_ROW>;
  let isShutdownRequested: boolean;
  let monitor: UpgradeDatabaseMonitorService;

  beforeEach(async () => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

    nextSample = async () => HEALTHY_ROW;
    isShutdownRequested = false;

    const module = await Test.createTestingModule({
      providers: [
        UpgradeDatabaseMonitorService,
        {
          provide: getDataSourceToken(),
          useValue: {
            transaction: async (
              run: (entityManager: {
                query: (sql: string) => Promise<unknown[]>;
              }) => Promise<unknown>,
            ) =>
              run({
                query: async (sql) =>
                  sql.startsWith('SET LOCAL') ? [] : [await nextSample()],
              }),
          },
        },
        {
          provide: CommandShutdownService,
          useValue: { isShutdownRequested: () => isShutdownRequested },
        },
      ],
    }).compile();

    monitor = module.get(UpgradeDatabaseMonitorService);
  });

  afterEach(async () => {
    await monitor.stop();
    jest.restoreAllMocks();
  });

  it('holds back new workspaces after two samples under pressure and lets them start after three healthy ones', async () => {
    nextSample = async () => UNDER_PRESSURE_ROW;

    await monitor.start({ canPause: true });
    await expect(
      monitor.waitUntilWorkspaceCanStart(WAITING_WORKSPACE),
    ).resolves.toBeUndefined();

    await jest.advanceTimersByTimeAsync(SAMPLE_INTERVAL_MS);

    const waitingDuringPause = trackSettlement(
      monitor.waitUntilWorkspaceCanStart(WAITING_WORKSPACE),
    );

    nextSample = async () => HEALTHY_ROW;
    await jest.advanceTimersByTimeAsync(2 * SAMPLE_INTERVAL_MS);
    expect(waitingDuringPause.isSettled).toBe(false);

    await jest.advanceTimersByTimeAsync(SAMPLE_INTERVAL_MS);
    expect(waitingDuringPause.isSettled).toBe(true);
  });

  it('fails a workspace held back for ten minutes, not counting time paused while none waits', async () => {
    nextSample = async () => UNDER_PRESSURE_ROW;

    await monitor.start({ canPause: true });
    await jest.advanceTimersByTimeAsync(15 * 60_000);

    const waitingWorkspace =
      monitor.waitUntilWorkspaceCanStart(WAITING_WORKSPACE);
    const settlement = trackSettlement(waitingWorkspace);

    await jest.advanceTimersByTimeAsync(9 * 60_000);
    expect(settlement.isSettled).toBe(false);

    const failure = expect(waitingWorkspace).rejects.toThrow(
      'Workspaces waited 10 minutes for the database to recover',
    );

    await jest.advanceTimersByTimeAsync(60_000);
    await failure;

    nextSample = async () => HEALTHY_ROW;
    await jest.advanceTimersByTimeAsync(SAMPLE_INTERVAL_MS);

    await expect(
      monitor.waitUntilWorkspaceCanStart(WAITING_WORKSPACE),
    ).resolves.toBeUndefined();
  });

  it('logs how long the pause has lasted and who waits on every sample while paused', async () => {
    nextSample = async () => UNDER_PRESSURE_ROW;

    await monitor.start({ canPause: true });
    await jest.advanceTimersByTimeAsync(2 * SAMPLE_INTERVAL_MS);

    expect(Logger.prototype.log).toHaveBeenLastCalledWith(
      expect.stringMatching(
        /\. Paused for 10s, under pressure \(connections\), 0 workspace\(s\) waiting\n/,
      ),
    );

    void monitor.waitUntilWorkspaceCanStart(WAITING_WORKSPACE);
    void monitor.waitUntilWorkspaceCanStart(OTHER_WAITING_WORKSPACE);

    expect(Logger.prototype.log).toHaveBeenCalledWith(
      expect.stringMatching(
        /^Workspace 20202020-0000-4000-8000-000000000005 5\/30 waiting: database paused\n\[upgrade\] event=workspace.waiting /,
      ),
    );

    nextSample = async () => HEALTHY_ROW;
    await jest.advanceTimersByTimeAsync(SAMPLE_INTERVAL_MS);

    expect(Logger.prototype.log).toHaveBeenLastCalledWith(
      expect.stringContaining(
        '. Paused for 20s, recovering, 2 workspace(s) waiting, the run fails in 10m if it lasts\n',
      ),
    );
    expect(Logger.prototype.log).toHaveBeenLastCalledWith(
      expect.stringContaining(
        'paused=true pausedSeconds=20 waitingWorkspaces=2',
      ),
    );
  });

  it('keeps logging the pause when samples fail', async () => {
    nextSample = async () => UNDER_PRESSURE_ROW;

    await monitor.start({ canPause: true });
    await jest.advanceTimersByTimeAsync(SAMPLE_INTERVAL_MS);

    void monitor.waitUntilWorkspaceCanStart(WAITING_WORKSPACE);

    nextSample = async () => {
      throw SAMPLE_TIMEOUT_ERROR;
    };
    await jest.advanceTimersByTimeAsync(SAMPLE_INTERVAL_MS);

    expect(Logger.prototype.warn).toHaveBeenLastCalledWith(
      expect.stringContaining(
        'Paused for 10s, under pressure (sampleTimedOut), 1 workspace(s) waiting, the run fails in 10m if it lasts\n',
      ),
    );
    expect(Logger.prototype.warn).toHaveBeenLastCalledWith(
      expect.stringContaining(
        'paused=true pausedSeconds=10 waitingWorkspaces=1',
      ),
    );
  });

  it('lets paused workspaces go when the monitor stops', async () => {
    nextSample = async () => UNDER_PRESSURE_ROW;

    await monitor.start({ canPause: true });
    await jest.advanceTimersByTimeAsync(SAMPLE_INTERVAL_MS);

    const waitingDuringPause = trackSettlement(
      monitor.waitUntilWorkspaceCanStart(WAITING_WORKSPACE),
    );

    await monitor.stop();
    await jest.advanceTimersByTimeAsync(0);

    expect(waitingDuringPause.isSettled).toBe(true);
  });

  it('keeps logging samples but never pauses when pausing is disabled', async () => {
    nextSample = async () => UNDER_PRESSURE_ROW;

    await monitor.start({ canPause: false });
    await jest.advanceTimersByTimeAsync(15 * 60_000);

    await expect(
      monitor.waitUntilWorkspaceCanStart(WAITING_WORKSPACE),
    ).resolves.toBeUndefined();
    expect(Logger.prototype.log).toHaveBeenCalledWith(
      expect.stringContaining('pressure=connections'),
    );
  });

  it('lets paused workspaces go when a shutdown is requested', async () => {
    nextSample = async () => UNDER_PRESSURE_ROW;

    await monitor.start({ canPause: true });
    await jest.advanceTimersByTimeAsync(SAMPLE_INTERVAL_MS);

    const waitingDuringPause = trackSettlement(
      monitor.waitUntilWorkspaceCanStart(WAITING_WORKSPACE),
    );

    isShutdownRequested = true;
    await jest.advanceTimersByTimeAsync(SAMPLE_INTERVAL_MS);

    expect(waitingDuringPause.isSettled).toBe(true);
  });

  it('counts driver read timeouts as pressure', async () => {
    nextSample = async () => {
      throw new QueryFailedError('SELECT', [], new Error('Query read timeout'));
    };

    await monitor.start({ canPause: true });
    await jest.advanceTimersByTimeAsync(SAMPLE_INTERVAL_MS);

    const waitingAfterTimeouts = trackSettlement(
      monitor.waitUntilWorkspaceCanStart(WAITING_WORKSPACE),
    );

    await jest.advanceTimersByTimeAsync(1);
    expect(waitingAfterTimeouts.isSettled).toBe(false);
  });

  it('counts sample timeouts as pressure but ignores other sample failures', async () => {
    nextSample = async () => {
      throw new Error('permission denied for function pg_current_wal_lsn');
    };

    await monitor.start({ canPause: true });
    await jest.advanceTimersByTimeAsync(2 * SAMPLE_INTERVAL_MS);

    await expect(
      monitor.waitUntilWorkspaceCanStart(WAITING_WORKSPACE),
    ).resolves.toBeUndefined();

    nextSample = async () => {
      throw SAMPLE_TIMEOUT_ERROR;
    };

    await jest.advanceTimersByTimeAsync(2 * SAMPLE_INTERVAL_MS);

    const waitingAfterTimeouts = trackSettlement(
      monitor.waitUntilWorkspaceCanStart(WAITING_WORKSPACE),
    );

    await jest.advanceTimersByTimeAsync(1);
    expect(waitingAfterTimeouts.isSettled).toBe(false);
  });
});
