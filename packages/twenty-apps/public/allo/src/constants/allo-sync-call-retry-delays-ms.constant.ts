// Allo stops redelivering once Twenty answers 200, so these delays must cover an outage of hours
export const ALLO_SYNC_CALL_RETRY_DELAYS_MS = [
  60_000, 600_000, 3_600_000, 21_600_000, 86_400_000,
] as const;
