import { useStore } from 'jotai';
import { useCallback } from 'react';

import { recordIndexSelectableRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexSelectableRecordIdsComponentSelector';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { getNewlyLoadedSelectableRecordIds } from '@/object-record/record-selection/utils/getNewlyLoadedSelectableRecordIds';
import { useAtomComponentFamilyStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateCallbackState';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

export const useSelectNewlyLoadedRecordsWhenAllSelected = () => {
  const hasUserSelectedAllRecords = useAtomComponentStateCallbackState(
    hasUserSelectedAllRecordsComponentState,
  );

  const isRecordSelectedFamilyState = useAtomComponentFamilyStateCallbackState(
    isRecordSelectedComponentFamilyState,
  );

  const selectableRecordIds = useAtomComponentSelectorCallbackState(
    recordIndexSelectableRecordIdsComponentSelector,
  );

  const store = useStore();

  const selectNewlyLoadedRecordsWhenAllSelected = useCallback(
    ({
      previouslyLoadedRecordIds,
      loadedRecordIds,
    }: {
      previouslyLoadedRecordIds: string[];
      loadedRecordIds: string[];
    }) => {
      if (!store.get(hasUserSelectedAllRecords)) {
        return;
      }

      const newlyLoadedSelectableRecordIds = getNewlyLoadedSelectableRecordIds({
        previouslyLoadedRecordIds,
        loadedRecordIds,
        selectableRecordIds: store.get(selectableRecordIds),
      });

      for (const recordId of newlyLoadedSelectableRecordIds) {
        store.set(isRecordSelectedFamilyState(recordId), true);
      }
    },
    [
      hasUserSelectedAllRecords,
      isRecordSelectedFamilyState,
      selectableRecordIds,
      store,
    ],
  );

  return { selectNewlyLoadedRecordsWhenAllSelected };
};
