export const INSTAGRAM_PROVIDER_NAME = 'instagram';

export const INSTAGRAM_PROFILE_BASE_URL = 'https://www.instagram.com/';

export const INSTAGRAM_OWNER_NAME_REQUEST_TIMEOUT_MILLISECONDS = 3_000;

export const UNIPILE_CHATS_PAGE_SIZE = 100;

export const UNIPILE_CHAT_PARTICIPANTS_PAGE_SIZE = 100;

export const UNIPILE_CHAT_PARTICIPANTS_MAX_PAGE_COUNT = 20;

// Spread over a day so a rate limit or a Unipile outage has time to clear
export const INSTAGRAM_UNIPILE_ACCOUNT_REMOVAL_RETRY_DELAYS_MILLISECONDS = [
  60 * 1000,
  10 * 60 * 1000,
  60 * 60 * 1000,
  6 * 60 * 60 * 1000,
  24 * 60 * 60 * 1000,
];
