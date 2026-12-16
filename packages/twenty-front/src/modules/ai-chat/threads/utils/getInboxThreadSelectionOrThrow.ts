import { type Store } from 'jotai/vanilla/store';
import { doNotTranslate } from 'twenty-shared/i18n';
import { CustomError, isDefined } from 'twenty-shared/utils';

import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { type HeadlessEngineCommandContextApi } from '@/command-menu-item/engine-command/types/HeadlessCommandContextApi';
import { selectedRecordIdsComponentSelector } from '@/object-record/record-selection/states/selectors/selectedRecordIdsComponentSelector';

export const getInboxThreadSelectionOrThrow = ({
  store,
  commandContext: { targetedRecordsRule, graphqlFilter, recordIndexId },
}: {
  store: Store;
  commandContext: Pick<
    HeadlessEngineCommandContextApi,
    'targetedRecordsRule' | 'graphqlFilter' | 'recordIndexId'
  >;
}): InboxThreadSelection => {
  if (targetedRecordsRule.mode === 'selection') {
    return { threadIds: targetedRecordsRule.selectedRecordIds };
  }

  if (!isDefined(graphqlFilter) || !isDefined(recordIndexId)) {
    throw new CustomError(
      doNotTranslate(
        'Cannot find the inbox threads targeted in the context store',
      ),
      'INBOX_THREADS_TARGETED_IN_CONTEXT_STORE_NOT_FOUND',
    );
  }

  return {
    filter: { and: [{ deletedAt: { is: 'NULL' } }, graphqlFilter] },
    recordIndexId,
    loadedThreadIds: store.get(
      selectedRecordIdsComponentSelector.selectorFamily({
        instanceId: recordIndexId,
      }),
    ),
  };
};
