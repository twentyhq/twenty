import {
  CHANNEL_INBOX_VIEW_PRESET_FILTERS,
  type ChannelInboxViewPresetFilter,
} from 'twenty-shared/ai';
import { type ViewPresetFilter } from 'twenty-shared/types';

export const isChannelInboxViewPresetFilter = (
  presetFilter: `${ViewPresetFilter}` | null | undefined,
): presetFilter is ChannelInboxViewPresetFilter =>
  CHANNEL_INBOX_VIEW_PRESET_FILTERS.some(
    (channelInboxViewPresetFilter) =>
      channelInboxViewPresetFilter === presetFilter,
  );
