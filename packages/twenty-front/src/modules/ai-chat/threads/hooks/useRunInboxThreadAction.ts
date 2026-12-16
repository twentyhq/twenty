import { useStore } from 'jotai';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { type InboxThreadActionInput } from '@/ai-chat/threads/types/InboxThreadActionInput';
import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { getInboxThreadActionFromSelection } from '@/ai-chat/threads/utils/getInboxThreadActionFromSelection';
import { useRefetchAggregateQueries } from '@/object-record/hooks/useRefetchAggregateQueries';
import { useRefetchFindManyRecords } from '@/object-record/hooks/useRefetchFindManyRecords';
import { PLACEHOLDER_RECORD_INDEX_ID } from '@/object-record/record-index/constants/PlaceholderRecordIndexId';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { selectedRecordIdsComponentSelector } from '@/object-record/record-selection/states/selectors/selectedRecordIdsComponentSelector';
import { logError } from '~/utils/logError';

export const useRunInboxThreadAction = () => {
  const store = useStore();
  const { resetRecordSelectionForInstance } = useResetRecordSelection(
    PLACEHOLDER_RECORD_INDEX_ID,
  );
  const { refetchFindManyRecords } = useRefetchFindManyRecords();
  const { refetchAggregateQueries } = useRefetchAggregateQueries();

  const runInboxThreadAction = async ({
    selection,
    execute,
  }: {
    selection: InboxThreadSelection;
    execute: (input: InboxThreadActionInput) => Promise<void>;
  }) => {
    const action = getInboxThreadActionFromSelection({
      selection,
      currentSelectedRecordIds:
        'filter' in selection
          ? store.get(
              selectedRecordIdsComponentSelector.selectorFamily({
                instanceId: selection.recordIndexId,
              }),
            )
          : undefined,
    });

    if (!isDefined(action)) {
      return;
    }

    if (isDefined(action.recordIndexIdToReset)) {
      resetRecordSelectionForInstance(action.recordIndexIdToReset);
    }

    await execute(action.input);

    if (!isDefined(action.input.filter)) {
      return;
    }

    const aiChatThreadObjectMetadataItem = store.get(
      aiChatThreadObjectMetadataItemSelector.atom,
    );

    if (!isDefined(aiChatThreadObjectMetadataItem)) {
      logError(
        doNotTranslate(
          'Cannot refresh the inbox after a bulk action because thread metadata is missing.',
        ),
      );

      return;
    }

    const refetchOptions = {
      objectMetadataNamePlural: aiChatThreadObjectMetadataItem.namePlural,
    };

    await Promise.all([
      refetchFindManyRecords(refetchOptions),
      refetchAggregateQueries(refetchOptions),
    ]).catch(logError);
  };

  return { runInboxThreadAction };
};
