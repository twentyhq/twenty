// A batch costs up to 5 API calls: one every 3s keeps a workspace near 100 calls per minute
export const INTERACTION_JOB_LIMITER = { max: 20, durationMs: 60_000 };

export const INTERACTION_JOB_RETRY_LIMIT = 3;
