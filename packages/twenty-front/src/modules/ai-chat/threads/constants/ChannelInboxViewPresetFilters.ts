import { ViewPresetFilter } from 'twenty-shared/types';

export const CHANNEL_INBOX_VIEW_PRESET_FILTERS = new Set<`${ViewPresetFilter}`>(
  [
    ViewPresetFilter.INBOX_CHANNEL_OPEN,
    ViewPresetFilter.INBOX_CHANNEL_SNOOZED,
    ViewPresetFilter.INBOX_CHANNEL_DONE,
  ],
);
