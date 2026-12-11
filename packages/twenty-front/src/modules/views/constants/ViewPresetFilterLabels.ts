import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type ViewPresetFilter } from 'twenty-shared/types';

type ViewPresetFilterLabel = {
  labelKey: MessageDescriptor;
  labelValue?: MessageDescriptor;
};

export const VIEW_PRESET_FILTER_LABELS: Record<
  `${ViewPresetFilter}`,
  ViewPresetFilterLabel
> = {
  INBOX_OPEN: {
    labelKey: msg`Status`,
    labelValue: msg({ message: 'Open', context: 'Inbox thread status' }),
  },
  INBOX_SNOOZED: { labelKey: msg`Status`, labelValue: msg`Snoozed` },
  INBOX_DONE: { labelKey: msg`Status`, labelValue: msg`Done` },
  INBOX_MENTIONS: { labelKey: msg`Mentions` },
  INBOX_CHANNEL_OPEN: {
    labelKey: msg`Status`,
    labelValue: msg({ message: 'Open', context: 'Inbox thread status' }),
  },
  INBOX_CHANNEL_SNOOZED: { labelKey: msg`Status`, labelValue: msg`Snoozed` },
  INBOX_CHANNEL_DONE: { labelKey: msg`Status`, labelValue: msg`Done` },
};
