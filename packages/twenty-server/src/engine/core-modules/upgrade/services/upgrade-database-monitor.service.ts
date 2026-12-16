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
import { QUERY_READ_TIMEOUT_MESSAGE } from 'src/engine/workspace-query-executor/constants/postgres-error-messages.constant';

const SAMPLE_INTERVAL_MS = 10_000;
const SAMPLE_STATEMENT_TIMEOUT_MS = 5_000;
const PAUSE_AFTER_PRESSURE_SAMPLES = 2;
const RESUME_AFTER_HEALTHY_SAMPLES = 3;
const MAX_WAIT_MS = 10 * 60_000;
const REPLICA_LAG_MIN_BYTES = 64 * 1024 * 1024;

// Physical walsenders have no database; logical (CDC) ones do. replay_lag
// alone grows while a replica that acks late has almost nothing to replay.
const DATABASE_SAMPLE_QUERY = `
  WITH physical_replica AS (
    SELECT
      replication.application_name AS name,
      extract(epoch FROM replication.replay_lag) AS lag_seconds,
      pg_wal_lsn_diff(pg_current_wal_lsn(), replication.replay_lsn) AS lag_bytes
    FROM pg_stat_replication replication
    JOIN pg_stat_activity activity ON activity.pid = replication.pid
    WHERE activity.datname IS NULL
  ),
  lagging_replica AS (
    SELECT name, lag_seconds
    FROM physical_replica
    WHERE lag_bytes >= ${REPLICA_LAG_MIN_BYTES}
    ORDER BY lag_seconds DESC NULLS LAST
    LIMIT 1
  )
  SELECT
    count(*) FILTER (WHERE state = 'active') AS "activeSessions",
    count(*) FILTER (WHERE wait_event_type = 'Lock') AS "lockWaiters",
    count(*) AS "connections",
    current_setting('max_connections')::int AS "maxConnections",
    coalesce(max(extract(epoch FROM now() - xact_start)), 0) AS "oldestTransactionSeconds",
    pg_current_wal_lsn() - '0/0'::pg_lsn AS "walBytes",
    (SELECT lag_seconds FROM lagging_replica) AS "maxReplicaLagSeconds",
    (SELECT max(lag_bytes) FROM physical_replica) AS "maxReplicaLagBytes",
    (SELECT name FROM lagging_replica) AS "laggingReplica"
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
  maxReplicaLagBytes: string | null;
  laggingReplica: string | null;
};

type WaitingWorkspace = {
  workspaceId: string;
  index: number;
  total: number;
};

type Pause = {
  startedAtMs: number;
  waitingSinceMs: number | undefined;
  waitingWorkspaces: number;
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
  private consecutivePressureSamples = 0;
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
    this.consecutivePressureSamples = 0;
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

    await this.runSample();
  }

  async stop(): Promise<void> {
    this.isRunning = false;
    clearTimeout(this.nextSampleTimeout);

    await this.inFlightSample;

    this.resume('monitor-stopped');
  }

  async waitUntilWorkspaceCanStart({
    workspaceId,
    index,
    total,
  }: WaitingWorkspace): Promise<void> {
    const pause = this.pause;

    if (!isDefined(pause)) {
      return;
    }

    pause.waitingSinceMs ??= Date.now();
    pause.waitingWorkspaces += 1;

    this.logger.log(
      formatUpgradeLog({
        humanMessage: `Workspace ${workspaceId} ${index + 1}/${total} waiting: database paused`,
        event: 'workspace.waiting',
        logFields: { workspaceId, index: index + 1, total },
      }),
    );

    try {
      await pause.gate;
    } finally {
      pause.waitingWorkspaces -= 1;
    }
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
    const pressureSignals = await this.sampleAndLog();

    if (this.canPause) {
      this.updatePause(pressureSignals);
    }
  }

  private async sampleAndLog(): Promise<string[] | undefined> {
    try {
      const sample = await this.querySample();
      const pressureSignals = evaluateDatabasePressure(sample);
      const databaseMessage =
        `Database: ${sample.activeSessions} active session(s), ${sample.lockWaiters} waiting on a lock, ` +
        `${sample.connections}/${sample.maxConnections} connections`;

      this.logger.log(
        formatUpgradeLog({
          humanMessage: isDefined(this.pause)
            ? `${databaseMessage}. ${this.describePause(this.pause, pressureSignals)}`
            : databaseMessage,
          event: 'database.sample',
          logFields: {
            ...sample,
            pressure:
              pressureSignals.length > 0 ? pressureSignals.join(',') : 'none',
            paused: isDefined(this.pause),
            pausedSeconds: isDefined(this.pause)
              ? this.getPausedSeconds(this.pause)
              : null,
            waitingWorkspaces: this.pause?.waitingWorkspaces ?? 0,
          },
        }),
      );

      return pressureSignals;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const hasTimedOut =
        isQueryCanceledError(error) ||
        errorMessage.includes(QUERY_READ_TIMEOUT_MESSAGE);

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

  private updatePause(pressureSignals: string[] | undefined): void {
    if (this.commandShutdownService.isShutdownRequested()) {
      this.resume('shutdown-requested');

      return;
    }

    if (isDefined(pressureSignals)) {
      const isUnderPressure = pressureSignals.length > 0;

      this.consecutivePressureSamples = isUnderPressure
        ? this.consecutivePressureSamples + 1
        : 0;
      this.consecutiveHealthySamples = isUnderPressure
        ? 0
        : this.consecutiveHealthySamples + 1;
    }

    if (!isDefined(this.pause)) {
      if (
        isDefined(pressureSignals) &&
        this.consecutivePressureSamples >= PAUSE_AFTER_PRESSURE_SAMPLES
      ) {
        this.startPause(pressureSignals);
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

  private startPause(pressureSignals: string[]): void {
    let release: () => void = () => {};
    let abort: (error: Error) => void = () => {};
    const gate = new Promise<void>((resolve, reject) => {
      release = resolve;
      abort = reject;
    });

    gate.catch(() => {});

    this.pause = {
      startedAtMs: Date.now(),
      waitingSinceMs: undefined,
      waitingWorkspaces: 0,
      gate,
      release,
      abort,
    };

    this.logger.warn(
      formatUpgradeLog({
        humanMessage:
          `Database under pressure (${pressureSignals.join(', ')}): ` +
          'pausing, workspaces in progress finish but no new one starts',
        event: 'database.paused',
        logFields: { pressure: pressureSignals.join(',') },
      }),
    );
  }

  private resume(reason: string): void {
    if (!isDefined(this.pause)) {
      return;
    }

    const pausedSeconds = this.getPausedSeconds(this.pause);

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
    this.consecutivePressureSamples = 0;

    this.logger.error(
      formatUpgradeLog({
        humanMessage: pauseAbortError.message,
        event: 'database.pause.aborted',
        logFields: { maxWaitMinutes: MAX_WAIT_MS / 60_000 },
      }),
    );
  }

  private getPausedSeconds(pause: Pause): number {
    return Math.round((Date.now() - pause.startedAtMs) / 1000);
  }

  private describePause(pause: Pause, pressureSignals: string[]): string {
    const pressure =
      pressureSignals.length > 0
        ? `under pressure (${pressureSignals.join(', ')})`
        : 'recovering';
    const description = `Paused for ${this.getPausedSeconds(pause)}s, ${pressure}, ${pause.waitingWorkspaces} workspace(s) waiting`;

    if (!isDefined(pause.waitingSinceMs)) {
      return description;
    }

    const minutesBeforeAbort = Math.ceil(
      (MAX_WAIT_MS - (Date.now() - pause.waitingSinceMs)) / 60_000,
    );

    return `${description}, the run fails in ${minutesBeforeAbort}m if it lasts`;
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
      maxReplicaLagBytes: isDefined(row.maxReplicaLagBytes)
        ? Number(row.maxReplicaLagBytes)
        : null,
      laggingReplica: row.laggingReplica,
      sampleDurationMs,
    };
  }
}
