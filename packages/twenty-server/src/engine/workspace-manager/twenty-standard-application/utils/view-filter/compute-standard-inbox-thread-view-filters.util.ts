import { ViewFilterOperand } from 'twenty-shared/types';

import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import {
  createStandardViewFilterFlatMetadata,
  type CreateStandardViewFilterArgs,
} from 'src/engine/workspace-manager/twenty-standard-application/utils/view-filter/create-standard-view-filter-flat-metadata.util';

export const computeStandardInboxThreadViewFilters = (
  args: Omit<CreateStandardViewFilterArgs<'inboxThread'>, 'context'>,
): Record<string, FlatViewFilter> => {
  return {
    needsInputPendingQuestionMessageIdIsNotEmpty:
      createStandardViewFilterFlatMetadata({
        ...args,
        objectName: 'inboxThread',
        context: {
          viewName: 'needsInput',
          viewFilterName: 'pendingQuestionMessageIdIsNotEmpty',
          fieldName: 'pendingQuestionMessageId',
          operand: ViewFilterOperand.IS_NOT_EMPTY,
          value: '',
        },
      }),
    assignedToMeAssigneeIsMe: createStandardViewFilterFlatMetadata({
      ...args,
      objectName: 'inboxThread',
      context: {
        viewName: 'assignedToMe',
        viewFilterName: 'assigneeIsMe',
        fieldName: 'assignee',
        operand: ViewFilterOperand.IS,
        value: JSON.stringify({
          isCurrentWorkspaceMemberSelected: true,
          selectedRecordIds: [],
        }),
      },
    }),
    assignedAssigneeIsNotEmpty: createStandardViewFilterFlatMetadata({
      ...args,
      objectName: 'inboxThread',
      context: {
        viewName: 'assigned',
        viewFilterName: 'assigneeIsNotEmpty',
        fieldName: 'assignee',
        operand: ViewFilterOperand.IS_NOT_EMPTY,
        value: '',
      },
    }),
    unassignedAssigneeIsEmpty: createStandardViewFilterFlatMetadata({
      ...args,
      objectName: 'inboxThread',
      context: {
        viewName: 'unassigned',
        viewFilterName: 'assigneeIsEmpty',
        fieldName: 'assignee',
        operand: ViewFilterOperand.IS_EMPTY,
        value: '',
      },
    }),
  };
};
