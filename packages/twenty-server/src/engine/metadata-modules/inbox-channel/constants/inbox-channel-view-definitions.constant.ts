import { ViewPresetFilter } from 'twenty-shared/types';

export const INBOX_CHANNEL_VIEW_DEFINITIONS = [
  {
    name: 'Open',
    icon: 'IconCircleDashed',
    presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
  },
  {
    name: 'Mentions',
    icon: 'IconAt',
    presetFilter: ViewPresetFilter.INBOX_MENTIONS,
  },
  {
    name: 'Snoozed',
    icon: 'IconZzz',
    presetFilter: ViewPresetFilter.INBOX_CHANNEL_SNOOZED,
  },
  {
    name: 'Done',
    icon: 'IconCircleCheck',
    presetFilter: ViewPresetFilter.INBOX_CHANNEL_DONE,
  },
] as const;
