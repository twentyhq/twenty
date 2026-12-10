// The import of the message can wait for LinkedIn's daily profile lookups to free up
export const LINKEDIN_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS = [
  60 * 1000,
  5 * 60 * 1000,
  30 * 60 * 1000,
  2 * 60 * 60 * 1000,
  6 * 60 * 60 * 1000,
  24 * 60 * 60 * 1000,
];
