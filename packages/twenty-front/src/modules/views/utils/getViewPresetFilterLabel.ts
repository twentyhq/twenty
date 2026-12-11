import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type ViewPresetFilter } from 'twenty-shared/types';

type ViewPresetFilterLabel = {
  labelKey: MessageDescriptor;
  labelValue?: MessageDescriptor;
};

export const getViewPresetFilterLabel = (
  presetFilter: `${ViewPresetFilter}`,
): ViewPresetFilterLabel => {
  switch (presetFilter) {
    case 'INBOX_OPEN':
    case 'INBOX_CHANNEL_OPEN':
      return {
        labelKey: msg`Status`,
        labelValue: msg({ message: 'Open', context: 'Inbox thread status' }),
      };
    case 'INBOX_SNOOZED':
    case 'INBOX_CHANNEL_SNOOZED':
      return { labelKey: msg`Status`, labelValue: msg`Snoozed` };
    case 'INBOX_DONE':
    case 'INBOX_CHANNEL_DONE':
      return { labelKey: msg`Status`, labelValue: msg`Done` };
    case 'INBOX_MENTIONS':
      return { labelKey: msg`Mentions` };
  }
};
