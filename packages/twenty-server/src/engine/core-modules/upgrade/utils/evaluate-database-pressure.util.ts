export type DatabaseSample = {
  activeSessions: number;
  lockWaiters: number;
  connections: number;
  maxConnections: number;
  oldestTransactionSeconds: number;
  walBytesPerSecond: number | null;
  sampleDurationMs: number;
};

const CONNECTIONS_RATIO_LIMIT = 0.9;
const LOCK_WAITERS_LIMIT = 20;
const SAMPLE_DURATION_MS_LIMIT = 1_000;

export const evaluateDatabasePressure = (
  sample: Pick<
    DatabaseSample,
    'connections' | 'maxConnections' | 'lockWaiters' | 'sampleDurationMs'
  >,
): string[] => {
  const pressureSignals: string[] = [];

  if (sample.connections >= sample.maxConnections * CONNECTIONS_RATIO_LIMIT) {
    pressureSignals.push('connections');
  }

  if (sample.lockWaiters >= LOCK_WAITERS_LIMIT) {
    pressureSignals.push('lockWaiters');
  }

  if (sample.sampleDurationMs >= SAMPLE_DURATION_MS_LIMIT) {
    pressureSignals.push('sampleDuration');
  }

  return pressureSignals;
};
