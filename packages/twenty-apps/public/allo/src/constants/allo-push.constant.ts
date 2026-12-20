import { type EnqueueJobsInput } from 'twenty-sdk/logic-function';

import { ALLO_SYNC_PEOPLE_PAGE_DELAY_MILLISECONDS } from 'src/constants/allo-sync-people.constant';

export const ALLO_PUSH_TIMEOUT_SECONDS = 300;

export const ALLO_PUSH_RECORDS_PER_JOB = 50;

export const ALLO_PUSH_JOB_RETRY_LIMIT = 2;

export const ALLO_PUSH_MAX_ATTEMPTS = 10;

export const ALLO_PUSH_RETRY_DELAY_MILLISECONDS = 10_000;

export const ALLO_TWENTY_LINK_ATTRIBUTE_LABEL = 'Twenty';

export const ALLO_PUSH_JOB_LIMITER: NonNullable<EnqueueJobsInput['limiter']> = {
  max: 1,
  durationMs: ALLO_SYNC_PEOPLE_PAGE_DELAY_MILLISECONDS,
};
