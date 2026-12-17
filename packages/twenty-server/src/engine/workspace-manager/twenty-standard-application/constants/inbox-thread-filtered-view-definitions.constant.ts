import { msg } from '@lingui/core/macro';
import { ViewFilterOperand } from 'twenty-shared/types';

import { i18nLabel } from 'src/engine/workspace-manager/twenty-standard-application/utils/i18n-label.util';

export const INBOX_THREAD_FILTERED_VIEW_DEFINITIONS = {
  needsInput: {
    view: {
      name: i18nLabel(msg({ message: 'Needs input', context: 'view.name' })),
      icon: 'IconHandClick',
    },
    filter: {
      fieldName: 'pendingQuestionMessageId',
      operand: ViewFilterOperand.IS_NOT_EMPTY,
      value: '',
    },
  },
  assignedToMe: {
    view: {
      name: i18nLabel(msg({ message: 'Assigned to me', context: 'view.name' })),
      icon: 'IconUserCircle',
    },
    filter: {
      fieldName: 'assignee',
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({
        isCurrentWorkspaceMemberSelected: true,
        selectedRecordIds: [],
      }),
    },
  },
  assigned: {
    view: {
      name: i18nLabel(msg({ message: 'Assigned', context: 'view.name' })),
      icon: 'IconUsers',
    },
    filter: {
      fieldName: 'assignee',
      operand: ViewFilterOperand.IS_NOT_EMPTY,
      value: '',
    },
  },
  unassigned: {
    view: {
      name: i18nLabel(msg({ message: 'Unassigned', context: 'view.name' })),
      icon: 'IconUserOff',
    },
    filter: {
      fieldName: 'assignee',
      operand: ViewFilterOperand.IS_EMPTY,
      value: '',
    },
  },
} as const;
