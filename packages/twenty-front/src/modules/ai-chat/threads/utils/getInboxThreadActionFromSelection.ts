import { isNonEmptyArray } from 'twenty-shared/utils';

import { type InboxThreadActionInput } from '@/ai-chat/threads/types/InboxThreadActionInput';
import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';

export const getInboxThreadActionFromSelection = ({
  selection,
  currentSelectedRecordIds,
}: {
  selection: InboxThreadSelection;
  currentSelectedRecordIds?: string[];
}):
  | { input: InboxThreadActionInput; recordIndexIdToReset?: string }
  | undefined => {
  if ('filter' in selection) {
    const isSelectionUnchanged =
      selection.loadedThreadIds === currentSelectedRecordIds;

    return {
      input: {
        filter: selection.filter,
        threadIds: selection.loadedThreadIds,
        isSelectAll: true,
      },
      recordIndexIdToReset: isSelectionUnchanged
        ? selection.recordIndexId
        : undefined,
    };
  }

  const { threadIds } = selection;

  if (!isNonEmptyArray(threadIds)) {
    return;
  }

  if (threadIds.length === 1) {
    return { input: { threadIds: [threadIds[0]] } };
  }

  return {
    input: { filter: { id: { in: threadIds } }, threadIds },
  };
};
