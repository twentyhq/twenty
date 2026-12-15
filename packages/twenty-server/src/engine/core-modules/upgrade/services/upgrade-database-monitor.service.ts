import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { DataSource } from 'typeorm';
import { isDefined } from 'twenty-shared/utils';

import { formatUpgradeLog } from 'src/engine/core-modules/upgrade/utils/format-upgrade-log.util';

const SAMPLE_INTERVAL_MS = 10_000;
const SAMPLE_STATEMENT_TIMEOUT_MS = 5_000;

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

@Injectable()
export class UpgradeDatabaseMonitorService {
  private readonly logger = new Logger(UpgradeDatabaseMonitorService.name);
  private isRunning = false;
  private nextSampleTimeout: NodeJS.Timeout | undefined;
  private inFlightSample: Promise<void> | undefined;
  private previousWalPosition:
    | { walBytes: number; sampledAtMs: number }
    | undefined;

  constructor(
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
  ) {}

  async start(): Promise<void> {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    this.previousWalPosition = undefined;

    await this.runSample();
  }

  async stop(): Promise<void> {
    this.isRunning = false;
    clearTimeout(this.nextSampleTimeout);

    await this.inFlightSample;
  }

  private async runSample(): Promise<void> {
    this.inFlightSample = this.sampleAndLog();

    await this.inFlightSample;

    if (this.isRunning) {
      this.nextSampleTimeout = setTimeout(
        () => void this.runSample(),
        SAMPLE_INTERVAL_MS,
      );
    }
  }

  private async sampleAndLog(): Promise<void> {
    try {
      const { row, sampleDurationMs } = await this.querySample();
      const sampledAtMs = Date.now();
      const walBytes = Number(row.walBytes);
      const walBytesPerSecond = isDefined(this.previousWalPosition)
        ? Math.round(
            ((walBytes - this.previousWalPosition.walBytes) * 1000) /
              (sampledAtMs - this.previousWalPosition.sampledAtMs),
          )
        : null;

      this.previousWalPosition = { walBytes, sampledAtMs };

      const activeSessions = Number(row.activeSessions);
      const lockWaiters = Number(row.lockWaiters);
      const connections = Number(row.connections);

      this.logger.log(
        formatUpgradeLog({
          humanMessage:
            `Database: ${activeSessions} active session(s), ${lockWaiters} waiting on a lock, ` +
            `${connections}/${row.maxConnections} connections`,
          event: 'database.sample',
          logFields: {
            activeSessions,
            lockWaiters,
            connections,
            maxConnections: row.maxConnections,
            oldestTransactionSeconds: Math.round(
              Number(row.oldestTransactionSeconds),
            ),
            walBytesPerSecond,
            maxReplicaLagSeconds: isDefined(row.maxReplicaLagSeconds)
              ? Number(Number(row.maxReplicaLagSeconds).toFixed(1))
              : null,
            sampleDurationMs,
          },
        }),
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      this.logger.warn(
        formatUpgradeLog({
          humanMessage: `Database sample failed: ${errorMessage}`,
          event: 'database.sample.failed',
          logFields: { error: errorMessage },
        }),
      );
    }
  }

  private async querySample(): Promise<{
    row: DatabaseSampleRow;
    sampleDurationMs: number;
  }> {
    return this.coreDataSource.transaction(async (entityManager) => {
      await entityManager.query(
        `SET LOCAL statement_timeout = ${SAMPLE_STATEMENT_TIMEOUT_MS}`,
      );

      const startedAtMs = Date.now();
      const [row]: DatabaseSampleRow[] = await entityManager.query(
        DATABASE_SAMPLE_QUERY,
      );

      return { row, sampleDurationMs: Date.now() - startedAtMs };
    });
  }
}
