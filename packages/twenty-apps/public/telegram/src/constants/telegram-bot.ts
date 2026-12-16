// Telegram answers 401 to a revoked token and 404 to a malformed one
export const TELEGRAM_REJECTED_BOT_TOKEN_ERROR_CODES = [401, 404];

// Telegram drops a draft after 30 seconds.
export const TELEGRAM_THINKING_DRAFT_REFRESH_INTERVAL_MS = 20_000;

export const TELEGRAM_API_BASE_URL = 'https://api.telegram.org';

export const TELEGRAM_API_REQUEST_TIMEOUT_MS = 10_000;

export const TELEGRAM_ASSISTANT_AGENT_BUDGET_SECONDS = 210;

export const TELEGRAM_ASSISTANT_ATTACHMENT_DOWNLOAD_TIMEOUT_MS = 20_000;

export const TELEGRAM_ASSISTANT_ATTACHMENT_IMPORT_TIMEOUT_MS = 45_000;

export const TELEGRAM_ASSISTANT_ATTACHMENT_MIME_TYPES: readonly string[] = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'application/pdf',
];

export const TELEGRAM_ASSISTANT_ATTACHMENT_UPLOAD_TIMEOUT_MS = 30_000;

export const TELEGRAM_ASSISTANT_DELIVERY_BUDGET_SECONDS = 225;

export const TELEGRAM_ASSISTANT_FEEDBACK = {
  POSITIVE: 'POSITIVE',
  NEGATIVE: 'NEGATIVE',
} as const;

export const TELEGRAM_ASSISTANT_HISTORY_TURN_LIMIT = 10;

export const TELEGRAM_ASSISTANT_MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;

export const TELEGRAM_ASSISTANT_REQUEST_OBJECT_NAME_SINGULAR =
  'telegramAssistantRequest';

export const TELEGRAM_ASSISTANT_REQUEST_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  STILL_RUNNING: 'STILL_RUNNING',
  DONE: 'DONE',
  FAILED: 'FAILED',
} as const;

export const TELEGRAM_ASSISTANT_REQUEST_TIMEOUT_SECONDS = 240;

export const TELEGRAM_DISCONNECT_COMMAND = '/disconnect';

export const TELEGRAM_FEEDBACK_CALLBACK_PREFIX = 'feedback';

export const TELEGRAM_LATE_ANSWER_CHECK_DELAY_MS = 30_000;

export const TELEGRAM_LATE_ANSWER_DELIVERY_BUDGET_SECONDS = 40;

export const TELEGRAM_LATE_ANSWER_GIVE_UP_AFTER_MS = 30 * 60_000;

export const TELEGRAM_LATE_ANSWER_TIMEOUT_SECONDS = 60;

export const TELEGRAM_PLAIN_MESSAGE_MAX_LENGTH = 4096;

export const TELEGRAM_RICH_MESSAGE_MAX_LENGTH = 30_000;

export const TELEGRAM_SEND_RETRY_MAX_WAIT_SECONDS = 20;

export const TELEGRAM_TYPING_REFRESH_INTERVAL_MS = 4000;

export const TELEGRAM_USER_KV_KEY_PREFIX = 'telegram-user';

export const TELEGRAM_USER_LINKS_PAGE_SIZE = 100;

export const TELEGRAM_USER_LINKS_REMOVE_ROUTE_PATH =
  '/telegram/user-links/remove';

export const TELEGRAM_WEBHOOK_ALLOWED_UPDATES = [
  'message',
  'my_chat_member',
  'callback_query',
];

export const TELEGRAM_WEBHOOK_ERROR_WINDOW_SECONDS = 3600;

export const TELEGRAM_WEBHOOK_SECRET_HEADER_NAME =
  'x-telegram-bot-api-secret-token';
