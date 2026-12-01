export const MEETING_SLOT_MS = 5 * 60 * 1000;

export const MEETING_SLOT_JOB_DELAY_BUFFER_MS = 60 * 1000;

// Delayed jobs reach 7 days at most, and the daily horizon cron covers the rest.
export const MEETING_SCHEDULE_HORIZON_MS = 6 * 24 * 60 * 60 * 1000;

export const MEETING_HORIZON_CRON_PATTERN = '0 0 * * *';

// Every install shares one API rate limit: each workspace runs the horizon
// cron at its own minute of the day instead of all at midnight.
export const MEETING_HORIZON_CRON_SPREAD_MS = 24 * 60 * 60 * 1000;

export const MEETING_INSTALL_LOOKBACK_MS = 60 * 60 * 1000;

export const MEETING_JOB_RETRY_LIMIT = 3;
