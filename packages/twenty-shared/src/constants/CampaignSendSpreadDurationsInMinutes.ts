// Capped well under the day after which campaign recovery fails deliveries
// still queued.
export const CAMPAIGN_SEND_SPREAD_DURATIONS_IN_MINUTES = [
  60, 240, 720,
] as const;
