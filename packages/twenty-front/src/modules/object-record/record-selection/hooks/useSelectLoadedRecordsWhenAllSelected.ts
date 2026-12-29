import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { activeRecordGroupTabIdComponentSelector } from '@/object-record/record-group/states/selectors/activeRecordGroupTabIdComponentSelector';
import { isRecordGroupTabsDisplayedComponentSelector } from '@/object-record/record-group/states/selectors/isRecordGroupTabsDisplayedComponentSelector';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { getRecordIdsToSelectAfterLoad } from '@/object-record/record-selection/utils/getRecordIdsToSelectAfterLoad';
import { useAtomComponentFamilyStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateCallbackState';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

export const useSelectLoadedRecordsWhenAllSelected = () => {
  const hasUserSelectedAllRecords = useAtomComponentStateCallbackState(
    hasUserSelectedAllRecordsComponentState,
  );

  const isRecordSelectedFamilyState = useAtomComponentFamilyStateCallbackState(
    isRecordSelectedComponentFamilyState,
  );

  const isRecordGroupTabsDisplayed = useAtomComponentSelectorCallbackState(
    isRecordGroupTabsDisplayedComponentSelector,
  );

  const activeRecordGroupTabId = useAtomComponentSelectorCallbackState(
    activeRecordGroupTabIdComponentSelector,
  );

  const store = useStore();

  const selectLoadedRecordsWhenAllSelected = useCallback(
    ({
      previouslyLoadedRecordIds,
      loadedRecordIds,
      recordGroupId,
    }: {
      previouslyLoadedRecordIds: string[];
      loadedRecordIds: string[];
      recordGroupId?: string;
    }) => {
      const isRecordGroupHiddenByTabs =
        store.get(isRecordGroupTabsDisplayed) &&
        isDefined(recordGroupId) &&
        recordGroupId !== store.get(activeRecordGroupTabId);

      if (!store.get(hasUserSelectedAllRecords) || isRecordGroupHiddenByTabs) {
        return;
      }

      const recordIdsToSelect = getRecordIdsToSelectAfterLoad({
        previouslyLoadedRecordIds,
        loadedRecordIds,
        isRecordGroup: isDefined(recordGroupId),
      });

      for (const recordId of recordIdsToSelect) {
        store.set(isRecordSelectedFamilyState(recordId), true);
      }
    },
    [
      activeRecordGroupTabId,
      hasUserSelectedAllRecords,
      isRecordGroupTabsDisplayed,
      isRecordSelectedFamilyState,
      store,
    ],
  );

  return { selectLoadedRecordsWhenAllSelected };
};
