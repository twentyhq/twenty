import { msg } from '@lingui/core/macro';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewPresetFilter } from 'twenty-shared/types';

import { INBOX_THREAD_FILTERED_VIEW_DEFINITIONS } from 'src/engine/workspace-manager/twenty-standard-application/constants/inbox-thread-filtered-view-definitions.constant';
import { i18nLabel } from 'src/engine/workspace-manager/twenty-standard-application/utils/i18n-label.util';

const buildFilteredChannelView = (
  viewName: keyof typeof INBOX_THREAD_FILTERED_VIEW_DEFINITIONS,
) => {
  const { view, filter } = INBOX_THREAD_FILTERED_VIEW_DEFINITIONS[viewName];

  return {
    ...view,
    presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
    filter: {
      fieldMetadataUniversalIdentifier:
        STANDARD_OBJECTS.inboxThread.fields[filter.fieldName]
          .universalIdentifier,
      operand: filter.operand,
      value: filter.value,
    },
  } as const;
};

export const INBOX_CHANNEL_VIEW_DEFINITIONS = [
  {
    name: i18nLabel(msg({ message: 'Open', context: 'view.name' })),
    icon: 'IconCircleDashed',
    position: 0,
    presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
    filter: null,
  },
  { ...buildFilteredChannelView('needsInput'), position: 0.5 },
  {
    name: i18nLabel(msg({ message: 'Mentions', context: 'view.name' })),
    icon: 'IconAt',
    position: 1,
    presetFilter: ViewPresetFilter.INBOX_MENTIONS,
    filter: null,
  },
  { ...buildFilteredChannelView('assignedToMe'), position: 1.25 },
  { ...buildFilteredChannelView('assigned'), position: 1.5 },
  { ...buildFilteredChannelView('unassigned'), position: 1.75 },
  {
    name: i18nLabel(msg({ message: 'Snoozed', context: 'view.name' })),
    icon: 'IconZzz',
    position: 2,
    presetFilter: ViewPresetFilter.INBOX_CHANNEL_SNOOZED,
    filter: null,
  },
  {
    name: i18nLabel(msg({ message: 'Done', context: 'view.name' })),
    icon: 'IconCircleCheck',
    position: 3,
    presetFilter: ViewPresetFilter.INBOX_CHANNEL_DONE,
    filter: null,
  },
] as const;
