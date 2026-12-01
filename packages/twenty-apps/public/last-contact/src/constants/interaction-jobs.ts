// A sync emits its participant batches all at once and each costs up to 5 API
// calls. One batch every 3s keeps a workspace near 100 calls per minute, a
// fifth of the limit every install shares, the same rate as the backfill.
export const INTERACTION_JOB_LIMITER = { max: 20, durationMs: 60_000 };

export const INTERACTION_JOB_RETRY_LIMIT = 3;
