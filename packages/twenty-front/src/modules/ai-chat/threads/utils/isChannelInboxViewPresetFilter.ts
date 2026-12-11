import { CHANNEL_INBOX_VIEW_PRESET_FILTERS } from '@/ai-chat/threads/constants/ChannelInboxViewPresetFilters';
import { type ChannelInboxViewPresetFilter } from 'twenty-shared/ai';
import { type ViewPresetFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const isChannelInboxViewPresetFilter = (
  presetFilter: `${ViewPresetFilter}` | null | undefined,
): presetFilter is ChannelInboxViewPresetFilter =>
  isDefined(presetFilter) &&
  CHANNEL_INBOX_VIEW_PRESET_FILTERS.has(presetFilter);
