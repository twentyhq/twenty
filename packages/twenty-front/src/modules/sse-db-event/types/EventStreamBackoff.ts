export type EventStreamBackoff = {
  consecutiveShortLivedStreamCount: number;
  nextCreationAllowedAt: number;
};
