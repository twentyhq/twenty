import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { INBOX_THREAD_FILTERED_VIEW_DEFINITIONS } from 'src/engine/workspace-manager/twenty-standard-application/constants/inbox-thread-filtered-view-definitions.constant';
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
          ...INBOX_THREAD_FILTERED_VIEW_DEFINITIONS.needsInput.filter,
        },
      }),
    assignedToMeAssigneeIsMe: createStandardViewFilterFlatMetadata({
      ...args,
      objectName: 'inboxThread',
      context: {
        viewName: 'assignedToMe',
        viewFilterName: 'assigneeIsMe',
        ...INBOX_THREAD_FILTERED_VIEW_DEFINITIONS.assignedToMe.filter,
      },
    }),
    unassignedAssigneeIsEmpty: createStandardViewFilterFlatMetadata({
      ...args,
      objectName: 'inboxThread',
      context: {
        viewName: 'unassigned',
        viewFilterName: 'assigneeIsEmpty',
        ...INBOX_THREAD_FILTERED_VIEW_DEFINITIONS.unassigned.filter,
      },
    }),
  };
};
