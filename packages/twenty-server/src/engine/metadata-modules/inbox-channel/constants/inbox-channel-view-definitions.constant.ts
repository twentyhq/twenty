import { msg } from '@lingui/core/macro';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewFilterOperand, ViewPresetFilter } from 'twenty-shared/types';

import { i18nLabel } from 'src/engine/workspace-manager/twenty-standard-application/utils/i18n-label.util';

const { assignee, pendingQuestionMessageId } =
  STANDARD_OBJECTS.inboxThread.fields;

export const INBOX_CHANNEL_VIEW_DEFINITIONS = [
  {
    name: i18nLabel(msg({ message: 'Open', context: 'view.name' })),
    icon: 'IconCircleDashed',
    position: 0,
    presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
    filter: null,
  },
  {
    name: i18nLabel(msg({ message: 'Needs input', context: 'view.name' })),
    icon: 'IconHandClick',
    position: 0.5,
    presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
    filter: {
      fieldMetadataUniversalIdentifier:
        pendingQuestionMessageId.universalIdentifier,
      operand: ViewFilterOperand.IS_NOT_EMPTY,
      value: '',
    },
  },
  {
    name: i18nLabel(msg({ message: 'Mentions', context: 'view.name' })),
    icon: 'IconAt',
    position: 1,
    presetFilter: ViewPresetFilter.INBOX_MENTIONS,
    filter: null,
  },
  {
    name: i18nLabel(msg({ message: 'Assigned to me', context: 'view.name' })),
    icon: 'IconUserCircle',
    position: 1.25,
    presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
    filter: {
      fieldMetadataUniversalIdentifier: assignee.universalIdentifier,
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({
        isCurrentWorkspaceMemberSelected: true,
        selectedRecordIds: [],
      }),
    },
  },
  {
    name: i18nLabel(msg({ message: 'Assigned', context: 'view.name' })),
    icon: 'IconUsers',
    position: 1.5,
    presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
    filter: {
      fieldMetadataUniversalIdentifier: assignee.universalIdentifier,
      operand: ViewFilterOperand.IS_NOT_EMPTY,
      value: '',
    },
  },
  {
    name: i18nLabel(msg({ message: 'Unassigned', context: 'view.name' })),
    icon: 'IconUserOff',
    position: 1.75,
    presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
    filter: {
      fieldMetadataUniversalIdentifier: assignee.universalIdentifier,
      operand: ViewFilterOperand.IS_EMPTY,
      value: '',
    },
  },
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
