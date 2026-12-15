import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { DataSource } from 'typeorm';
import { isDefined } from 'twenty-shared/utils';

import { CommandShutdownService } from 'src/database/commands/command-runners/command-shutdown.service';
import { isQueryCanceledError } from 'src/engine/api/graphql/workspace-query-runner/utils/is-query-canceled-error.util';
import {
  type DatabaseSample,
  evaluateDatabasePressure,
} from 'src/engine/core-modules/upgrade/utils/evaluate-database-pressure.util';
import { formatUpgradeLog } from 'src/engine/core-modules/upgrade/utils/format-upgrade-log.util';

const SAMPLE_INTERVAL_MS = 10_000;
const SAMPLE_STATEMENT_TIMEOUT_MS = 5_000;
const PAUSE_AFTER_UNDER_WATER_SAMPLES = 2;
const RESUME_AFTER_HEALTHY_SAMPLES = 3;
const MAX_WAIT_MS = 10 * 60_000;

// Not filtered on current_database(): CPU, connections and WAL are shared by the whole server.
const DATABASE_SAMPLE_QUERY = `
  SELECT
    count(*) FILTER (WHERE state = 'active') AS "activeSessions",
    count(*) FILTER (WHERE wait_event_type = 'Lock') AS "lockWaiters",
    count(*) AS "connections",
    current_setting('max_connections')::int AS "maxConnections",
    coalesce(max(extract(epoch FROM now() - xact_start)), 0) AS "oldestTransactionSeconds",
    pg_current_wal_lsn() - '0/0'::pg_lsn AS "walBytes",
    (SELECT max(extract(epoch FROM replay_lag)) FROM pg_stat_replication) AS "maxReplicaLagSeconds"
  FROM pg_stat_activity
  WHERE backend_type = 'client backend' AND pid <> pg_backend_pid()
`;

type DatabaseSampleRow = {
  activeSessions: string;
  lockWaiters: string;
  connections: string;
  maxConnections: number;
  oldestTransactionSeconds: string;
  walBytes: string;
  maxReplicaLagSeconds: string | null;
};

type Pause = {
  startedAtMs: number;
  // The wait limit only counts time a workspace is actually held back.
  waitingSinceMs: number | undefined;
  gate: Promise<void>;
  release: () => void;
  abort: (error: Error) => void;
};

@Injectable()
export class UpgradeDatabaseMonitorService {
  private readonly logger = new Logger(UpgradeDatabaseMonitorService.name);
  private isRunning = false;
  private canPause = true;
  private nextSampleTimeout: NodeJS.Timeout | undefined;
  private inFlightSample: Promise<void> | undefined;
  private previousWalPosition:
    | { walBytes: number; sampledAtMs: number }
    | undefined;
  private consecutiveUnderWaterSamples = 0;
  private consecutiveHealthySamples = 0;
  private pause: Pause | undefined;

  constructor(
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    private readonly commandShutdownService: CommandShutdownService,
  ) {}

  async start({ canPause }: { canPause: boolean }): Promise<void> {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    this.canPause = canPause;
    this.previousWalPosition = undefined;
    this.consecutiveUnderWaterSamples = 0;
    this.consecutiveHealthySamples = 0;

    if (!canPause) {
      this.logger.warn(
        formatUpgradeLog({
          humanMessage:
            'Database pause disabled: samples are logged but the upgrade never pauses',
          event: 'database.pause.disabled',
        }),
      );
    }

    await this.warnIfOtherRolesAreHidden();
    await this.runSample();
  }

  async stop(): Promise<void> {
    this.isRunning = false;
    clearTimeout(this.nextSampleTimeout);

    await this.inFlightSample;

    this.resume('monitor-stopped');
  }

  async waitUntilWorkspaceCanStart(): Promise<void> {
    const pause = this.pause;

    if (!isDefined(pause)) {
      return;
    }

    pause.waitingSinceMs ??= Date.now();

    await pause.gate;
  }

  private async runSample(): Promise<void> {
    this.inFlightSample = this.sampleAndUpdatePause();

    await this.inFlightSample;

    if (this.isRunning) {
      this.nextSampleTimeout = setTimeout(
        () => void this.runSample(),
        SAMPLE_INTERVAL_MS,
      );
    }
  }

  private async sampleAndUpdatePause(): Promise<void> {
    const underWaterSignals = await this.sampleAndLog();

    if (this.canPause) {
      this.updatePause(underWaterSignals);
    }
  }

  // Resolves to undefined when the sample failed for a reason that says
  // nothing about load, such as a missing privilege.
  private async sampleAndLog(): Promise<string[] | undefined> {
    try {
      const sample = await this.querySample();
      const underWaterSignals = evaluateDatabasePressure(sample);

      this.logger.log(
        formatUpgradeLog({
          humanMessage:
            `Database: ${sample.activeSessions} active session(s), ${sample.lockWaiters} waiting on a lock, ` +
            `${sample.connections}/${sample.maxConnections} connections`,
          event: 'database.sample',
          logFields: {
            ...sample,
            underWater:
              underWaterSignals.length > 0 ? underWaterSignals.join(',') : 'no',
            paused: isDefined(this.pause),
          },
        }),
      );

      return underWaterSignals;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const hasTimedOut = isQueryCanceledError(error);

      this.logger.warn(
        formatUpgradeLog({
          humanMessage: `Database sample failed: ${errorMessage}`,
          event: 'database.sample.failed',
          logFields: { error: errorMessage, hasTimedOut },
        }),
      );

      return hasTimedOut ? ['sampleTimedOut'] : undefined;
    }
  }

  private updatePause(underWaterSignals: string[] | undefined): void {
    if (this.commandShutdownService.isShutdownRequested()) {
      this.resume('shutdown-requested');

      return;
    }

    if (isDefined(underWaterSignals)) {
      const isUnderWater = underWaterSignals.length > 0;

      this.consecutiveUnderWaterSamples = isUnderWater
        ? this.consecutiveUnderWaterSamples + 1
        : 0;
      this.consecutiveHealthySamples = isUnderWater
        ? 0
        : this.consecutiveHealthySamples + 1;
    }

    if (!isDefined(this.pause)) {
      if (
        isDefined(underWaterSignals) &&
        this.consecutiveUnderWaterSamples >= PAUSE_AFTER_UNDER_WATER_SAMPLES
      ) {
        this.startPause(underWaterSignals);
      }

      return;
    }

    if (this.consecutiveHealthySamples >= RESUME_AFTER_HEALTHY_SAMPLES) {
      this.resume('database-recovered');

      return;
    }

    if (
      isDefined(this.pause.waitingSinceMs) &&
      Date.now() - this.pause.waitingSinceMs >= MAX_WAIT_MS
    ) {
      this.abortPause();
    }
  }

  private startPause(underWaterSignals: string[]): void {
    let release: () => void = () => {};
    let abort: (error: Error) => void = () => {};
    const gate = new Promise<void>((resolve, reject) => {
      release = resolve;
      abort = reject;
    });

    // Rejecting with nobody waiting must not crash the process.
    gate.catch(() => {});

    this.pause = {
      startedAtMs: Date.now(),
      waitingSinceMs: undefined,
      gate,
      release,
      abort,
    };

    this.logger.warn(
      formatUpgradeLog({
        humanMessage:
          `Database under pressure (${underWaterSignals.join(', ')}): ` +
          'pausing, workspaces in progress finish but no new one starts',
        event: 'database.paused',
        logFields: { underWater: underWaterSignals.join(',') },
      }),
    );
  }

  private resume(reason: string): void {
    if (!isDefined(this.pause)) {
      return;
    }

    const pausedSeconds = Math.round(
      (Date.now() - this.pause.startedAtMs) / 1000,
    );

    this.pause.release();
    this.pause = undefined;

    this.logger.log(
      formatUpgradeLog({
        humanMessage: `Resuming after ${pausedSeconds}s paused (${reason})`,
        event: 'database.resumed',
        logFields: { reason, pausedSeconds },
      }),
    );
  }

  private abortPause(): void {
    if (!isDefined(this.pause)) {
      return;
    }

    const pauseAbortError = new Error(
      `Workspaces waited ${MAX_WAIT_MS / 60_000} minutes for the database to recover. ` +
        'Rerun the upgrade once it does.',
    );

    this.pause.abort(pauseAbortError);
    this.pause = undefined;
    this.consecutiveUnderWaterSamples = 0;

    this.logger.error(
      formatUpgradeLog({
        humanMessage: pauseAbortError.message,
        event: 'database.pause.aborted',
        logFields: { maxWaitMinutes: MAX_WAIT_MS / 60_000 },
      }),
    );
  }

  private async warnIfOtherRolesAreHidden(): Promise<void> {
    const [{ canReadAllStats }]: { canReadAllStats: boolean }[] =
      await this.coreDataSource.query(
        `SELECT pg_has_role(current_user, 'pg_read_all_stats', 'USAGE') AS "canReadAllStats"`,
      );

    if (canReadAllStats) {
      return;
    }

    this.logger.warn(
      formatUpgradeLog({
        humanMessage:
          "The database role cannot see other roles' sessions or replica lag, so pauses only react to its own load. " +
          'Grant it pg_monitor to watch the whole server.',
        event: 'database.monitor.limited',
        logFields: { missingRole: 'pg_read_all_stats' },
      }),
    );
  }

  private async querySample(): Promise<DatabaseSample> {
    const { row, sampleDurationMs } = await this.coreDataSource.transaction(
      async (entityManager) => {
        await entityManager.query(
          `SET LOCAL statement_timeout = ${SAMPLE_STATEMENT_TIMEOUT_MS}`,
        );

        const startedAtMs = Date.now();
        const [row]: DatabaseSampleRow[] = await entityManager.query(
          DATABASE_SAMPLE_QUERY,
        );

        return { row, sampleDurationMs: Date.now() - startedAtMs };
      },
    );

    const sampledAtMs = Date.now();
    const walBytes = Number(row.walBytes);
    const walBytesPerSecond = isDefined(this.previousWalPosition)
      ? Math.round(
          ((walBytes - this.previousWalPosition.walBytes) * 1000) /
            (sampledAtMs - this.previousWalPosition.sampledAtMs),
        )
      : null;

    this.previousWalPosition = { walBytes, sampledAtMs };

    return {
      activeSessions: Number(row.activeSessions),
      lockWaiters: Number(row.lockWaiters),
      connections: Number(row.connections),
      maxConnections: row.maxConnections,
      oldestTransactionSeconds: Math.round(
        Number(row.oldestTransactionSeconds),
      ),
      walBytesPerSecond,
      maxReplicaLagSeconds: isDefined(row.maxReplicaLagSeconds)
        ? Number(Number(row.maxReplicaLagSeconds).toFixed(1))
        : null,
      sampleDurationMs,
    };
  }
}
