export const INGEST_MESSAGE_MAX_PARTICIPANT_COUNT = 256;

export const INGEST_MESSAGES_MAX_BATCH_SIZE = 100;

export const MESSENGER_HANDLE_WEBHOOK_EVENT_TIMEOUT_SECONDS = 30;

export const MESSENGER_WEBHOOK_RATE_LIMIT_RETRY_LIMIT = 3;

// A receipt can arrive before its message is imported, which waits on Unipile and its rate limits
export const MESSENGER_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS = [
  60 * 1000,
  5 * 60 * 1000,
  30 * 60 * 1000,
];

export const MESSENGER_SEND_MESSAGE_TIMEOUT_SECONDS = 60;

export const MESSENGER_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY = {
  type: 'string' as const,
  label: 'Send from',
  format: 'connection',
};
