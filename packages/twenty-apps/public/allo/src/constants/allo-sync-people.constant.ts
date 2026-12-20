export const ALLO_SYNC_PEOPLE_JOB_RETRY_LIMIT = 3;

// About what one page of pushes takes at Allo's 5 writes a second per key, so pages don't pile up
export const ALLO_SYNC_PEOPLE_PAGE_DELAY_MILLISECONDS = 20_000;
