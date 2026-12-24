export const ALLO_SYNC_PEOPLE_JOB_RETRY_LIMIT = 3;

// About what one page of pushes takes at Allo's 5 writes a second per key, so pages don't pile up
export const ALLO_SYNC_PEOPLE_PAGE_DELAY_MILLISECONDS = 20_000;

// Twenty's workers can serve the setting's old value for 10 seconds after it is saved
export const ALLO_APPLY_CONTACT_SYNC_DELAY_MILLISECONDS = 15_000;
