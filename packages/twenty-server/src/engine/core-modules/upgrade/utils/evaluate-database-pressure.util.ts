import { isDefined } from 'twenty-shared/utils';

export type DatabaseSample = {
  activeSessions: number;
  lockWaiters: number;
  connections: number;
  maxConnections: number;
  oldestTransactionSeconds: number;
  walBytesPerSecond: number | null;
  maxReplicaLagSeconds: number | null;
  sampleDurationMs: number;
};

// First guesses, to tune from cloud upgrade logs. Active sessions are left out:
// their limit depends on the server's CPU count, which SQL cannot read.
const UNDER_WATER_CONNECTIONS_RATIO = 0.9;
const UNDER_WATER_LOCK_WAITERS = 20;
const UNDER_WATER_REPLICA_LAG_SECONDS = 30;
const UNDER_WATER_SAMPLE_DURATION_MS = 1_000;

export const evaluateDatabasePressure = (sample: DatabaseSample): string[] => {
  const underWaterSignals: string[] = [];

  if (
    sample.connections >=
    sample.maxConnections * UNDER_WATER_CONNECTIONS_RATIO
  ) {
    underWaterSignals.push('connections');
  }

  if (sample.lockWaiters >= UNDER_WATER_LOCK_WAITERS) {
    underWaterSignals.push('lockWaiters');
  }

  if (
    isDefined(sample.maxReplicaLagSeconds) &&
    sample.maxReplicaLagSeconds >= UNDER_WATER_REPLICA_LAG_SECONDS
  ) {
    underWaterSignals.push('replicaLag');
  }

  if (sample.sampleDurationMs >= UNDER_WATER_SAMPLE_DURATION_MS) {
    underWaterSignals.push('sampleDuration');
  }

  return underWaterSignals;
};
