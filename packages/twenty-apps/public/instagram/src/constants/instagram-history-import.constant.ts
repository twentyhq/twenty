import { type EnqueueJobsInput } from 'twenty-sdk/logic-function';

export const INSTAGRAM_INITIAL_SYNC_MAX_WAIT_MILLISECONDS = 30 * 60 * 1000;

export const INSTAGRAM_INITIAL_SYNC_POLL_DELAY_MILLISECONDS = 30 * 1000;

export const INSTAGRAM_HISTORY_IMPORT_CHAT_JOB_RETRY_LIMIT = 3;

export const INSTAGRAM_HISTORY_IMPORT_CONTACTS_JOB_LIMITER: NonNullable<
  EnqueueJobsInput['limiter']
> = { max: 60, durationMs: 60 * 1000 };

export const INSTAGRAM_HISTORY_IMPORT_DEBOUNCE_MILLISECONDS = 15 * 1000;

export const INSTAGRAM_HISTORY_IMPORT_MESSAGES_JOB_LIMITER: NonNullable<
  EnqueueJobsInput['limiter']
> = { max: 30, durationMs: 60 * 1000 };

export const INSTAGRAM_HISTORY_IMPORT_PLANNER_QUEUEING_GRACE_MILLISECONDS =
  60 * 1000;

export const INSTAGRAM_HISTORY_IMPORT_REFRESH_INTERVAL_MILLISECONDS =
  10 * 60 * 1000;

export const INSTAGRAM_HISTORY_IMPORT_REPEATED_PAGE_LIMIT = 3;

export const INSTAGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS = 900;

// Right after linking, Instagram is still handing the account's history over
export const INSTAGRAM_CONNECT_HISTORY_IMPORT_DELAY_MILLISECONDS = 60 * 1000;

export const INSTAGRAM_HISTORY_CONVERSATION_LIMIT = 100;
