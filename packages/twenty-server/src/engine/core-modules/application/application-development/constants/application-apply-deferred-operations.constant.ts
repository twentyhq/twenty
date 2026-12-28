export const APPLICATION_APPLY_DEFERRED_OPERATIONS = {
  POLL_INTERVAL_MS: 1_000,
  // Below the 360s a worker gets to finish its jobs when it shuts down
  TIMEOUT_MS: 300_000,
} as const;
