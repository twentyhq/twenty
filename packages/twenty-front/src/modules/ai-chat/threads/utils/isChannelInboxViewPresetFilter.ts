import { type ChannelInboxViewPresetFilter } from 'twenty-shared/ai';
import { ViewPresetFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

const CHANNEL_INBOX_VIEW_PRESET_FILTERS = new Set<`${ViewPresetFilter}`>([
  ViewPresetFilter.INBOX_CHANNEL_OPEN,
  ViewPresetFilter.INBOX_CHANNEL_SNOOZED,
  ViewPresetFilter.INBOX_CHANNEL_DONE,
]);

export const isChannelInboxViewPresetFilter = (
  presetFilter: `${ViewPresetFilter}` | null | undefined,
): presetFilter is ChannelInboxViewPresetFilter =>
  isDefined(presetFilter) &&
  CHANNEL_INBOX_VIEW_PRESET_FILTERS.has(presetFilter);
