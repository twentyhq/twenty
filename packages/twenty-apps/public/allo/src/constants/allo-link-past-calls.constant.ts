export const ALLO_LINK_PAST_CALLS_TIMEOUT_SECONDS = 300;

export const ALLO_LINK_PAST_CALLS_PEOPLE_PER_JOB = 200;

// Queue retries rerun one attempt after a platform failure; attempts are the chain of jobs that wait out the API rate limit
export const ALLO_LINK_PAST_CALLS_JOB_RETRY_LIMIT = 2;

export const ALLO_LINK_PAST_CALLS_MAX_ATTEMPTS = 10;

// One application API rate window, plus up to another of jitter so the jobs of a large import retry apart
export const ALLO_LINK_PAST_CALLS_RETRY_DELAY_MILLISECONDS = 60_000;

export const ALLO_INTERRUPTED_CLAIM_RESUME_WINDOW_MILLISECONDS =
  24 * 60 * 60 * 1_000;
