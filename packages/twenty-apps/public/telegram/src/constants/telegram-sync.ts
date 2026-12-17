import { type TelegramSettings } from 'src/types/telegram-settings.type';

// A receipt can arrive before its message is imported, which waits on Unipile and its rate limits
export const TELEGRAM_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS = [
  60 * 1000,
  5 * 60 * 1000,
  30 * 60 * 1000,
];

export const DEFAULT_TELEGRAM_SETTINGS: TelegramSettings = {
  importPolicy: 'SELECTED',
  selectedChats: [],
  contactAutoCreationPolicy: 'SENT',
};

export const INGEST_MESSAGES_MAX_BATCH_SIZE = 100;

export const INGEST_MESSAGE_MAX_PARTICIPANT_COUNT = 256;

export const TELEGRAM_ACCOUNT_PROFILE_REQUEST_TIMEOUT_MILLISECONDS = 3_000;

export const TELEGRAM_CHAT_OPTIONS_MAX_COUNT = 200;

export const TELEGRAM_CHAT_OPTIONS_PAGE_SIZE = 50;

export const TELEGRAM_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY = {
  type: 'string' as const,
  label: 'Send from',
  format: 'connection',
};

export const TELEGRAM_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY = {
  type: 'string' as const,
  description:
    'Handle of the connected Telegram account to use. Only needed when several accounts are available: the tool then fails and lists their handles.',
};

export const TELEGRAM_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS = 30;

export const TELEGRAM_PROVIDER_NAME = 'telegram';

export const TELEGRAM_SELECTED_CHATS_MAX_COUNT = 200;

export const TELEGRAM_SELECTED_CHAT_NAME_MAX_LENGTH = 200;

export const TELEGRAM_SEND_MESSAGE_TIMEOUT_SECONDS = 60;

export const TELEGRAM_SETTINGS_ROUTE_PATHS = {
  get: '/telegram/settings',
  update: '/telegram/settings/update',
  syncHistory: '/telegram/history/sync',
  listChats: '/telegram/chats',
} as const;

export const TELEGRAM_WEBHOOK_RATE_LIMIT_RETRY_LIMIT = 3;
