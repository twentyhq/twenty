export const ALLO_SYNC_PEOPLE_JOB_RETRY_LIMIT = 3;

// A page of 50 took up to 62 seconds on a real account, and pages that overlap stop early, most likely on Allo's rate limit
export const ALLO_SYNC_PEOPLE_PAGE_DELAY_MILLISECONDS = 90_000;

// Twenty's workers can serve the setting's old value for 10 seconds after it is saved
export const ALLO_START_PEOPLE_SYNC_DELAY_MILLISECONDS = 15_000;
