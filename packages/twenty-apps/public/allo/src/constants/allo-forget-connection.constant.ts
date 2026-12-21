import { ALLO_PUSH_TIMEOUT_SECONDS } from 'src/constants/allo-push.constant';

export const ALLO_FORGET_CONNECTION_JOB_RETRY_LIMIT = 3;

export const ALLO_FORGET_CONNECTION_PAGE_SIZE = 50;

// Up to 3 key-value calls per record count against the app's API budget shared by all workspaces, and nothing reads these keys
export const ALLO_FORGET_CONNECTION_PAGE_DELAY_MILLISECONDS = 300_000;

// Pushes that read the key before the disconnect can still write keys until they time out
export const ALLO_FORGET_CONNECTION_START_DELAY_MILLISECONDS =
  ALLO_PUSH_TIMEOUT_SECONDS * 1_000;
