// A receipt can arrive before its message is imported, which waits on Unipile and its rate limits
export const INSTAGRAM_MESSAGE_READ_RETRY_DELAYS_MILLISECONDS = [
  60 * 1000,
  5 * 60 * 1000,
  30 * 60 * 1000,
];
