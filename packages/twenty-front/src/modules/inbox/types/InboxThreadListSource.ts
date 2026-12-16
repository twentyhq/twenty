import { type InboxThreadPresetFilter } from 'twenty-shared/ai';

import { type InboxChannelView } from '@/inbox/types/InboxChannelView';

export type InboxThreadListSource =
  | { type: 'recent' }
  | { type: 'presetFilter'; presetFilter: InboxThreadPresetFilter }
  | { type: 'channel'; channelView: InboxChannelView };
