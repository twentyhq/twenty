// Spread over a day so a rate limit or a Unipile outage has time to clear
export const TELEGRAM_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS = [
  60 * 1000,
  10 * 60 * 1000,
  60 * 60 * 1000,
  6 * 60 * 60 * 1000,
  24 * 60 * 60 * 1000,
];

export const UNIPILE_CHATS_PAGE_SIZE = 100;

export const UNIPILE_CHAT_MESSAGES_PAGE_SIZE = 20;

export const UNIPILE_CHAT_PARTICIPANTS_MAX_PAGE_COUNT = 20;

export const UNIPILE_CHAT_PARTICIPANTS_PAGE_SIZE = 100;

export const UNIPILE_HOSTED_AUTH_LINK_TTL_MILLISECONDS = 60 * 60 * 1000;

export const UNIPILE_WEBHOOK_SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

export const UNIPILE_API_BASE_URL = 'https://api.unipile.com';
