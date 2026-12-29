import { type InboxThreadStatus } from 'twenty-shared/ai';
import { ViewPresetFilter } from 'twenty-shared/types';

export const INBOX_THREAD_SCOPE_BY_CHANNEL_VIEW_PRESET_FILTER: Partial<
  Record<ViewPresetFilter, InboxThreadStatus['scope']>
> = {
  [ViewPresetFilter.INBOX_CHANNEL_OPEN]: 'INBOX',
  [ViewPresetFilter.INBOX_CHANNEL_SNOOZED]: 'SNOOZED',
  [ViewPresetFilter.INBOX_CHANNEL_DONE]: 'ARCHIVED',
};
