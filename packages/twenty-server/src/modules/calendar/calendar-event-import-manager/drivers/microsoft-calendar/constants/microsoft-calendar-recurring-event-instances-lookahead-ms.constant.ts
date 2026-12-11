// Graph only expands a series within an end date; a year past the horizon still finds the next yearly occurrence.
export const MICROSOFT_CALENDAR_RECURRING_EVENT_INSTANCES_LOOKAHEAD_MS =
  1000 * 60 * 60 * 24 * 366;
