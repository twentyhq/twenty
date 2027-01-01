import { ALLO_PUSH_RETRY_DELAY_MILLISECONDS } from 'src/constants/allo-push.constant';

// Doubled on each attempt so a large import drains through Allo's 5 writes a second per key; jitter spreads the jobs
export const getAlloPushRetryDelayMilliseconds = (attempt: number): number =>
  Math.floor(
    ALLO_PUSH_RETRY_DELAY_MILLISECONDS *
      2 ** (attempt - 1) *
      (1 + Math.random()),
  );
