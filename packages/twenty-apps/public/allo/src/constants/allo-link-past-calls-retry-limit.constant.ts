// The most the platform allows: backoff doubles from 1s, so these retries outlast the 60s application API rate window
export const ALLO_LINK_PAST_CALLS_RETRY_LIMIT = 10;
