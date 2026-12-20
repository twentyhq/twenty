export const ALLO_PUSH_PEOPLE_TIMEOUT_SECONDS = 300;

export const ALLO_PUSH_PEOPLE_PER_JOB = 50;

export const ALLO_PUSH_PEOPLE_JOB_RETRY_LIMIT = 2;

export const ALLO_PUSH_PEOPLE_MAX_ATTEMPTS = 10;

// Allo allows 5 writes a second per key; the jitter keeps the jobs of a large import from retrying together
export const ALLO_PUSH_PEOPLE_RETRY_DELAY_MILLISECONDS = 10_000;
