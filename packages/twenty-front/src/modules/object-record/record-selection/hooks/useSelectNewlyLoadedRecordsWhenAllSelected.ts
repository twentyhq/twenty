import { useStore } from 'jotai';
import { useCallback } from 'react';

import { recordIndexSelectableRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexSelectableRecordIdsComponentSelector';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { recordIdsLoadedUnderSelectAllComponentState } from '@/object-record/record-selection/states/recordIdsLoadedUnderSelectAllComponentState';
import { getNewlyLoadedSelectableRecordIds } from '@/object-record/record-selection/utils/getNewlyLoadedSelectableRecordIds';
import { useAtomComponentFamilyStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateCallbackState';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

export const useSelectNewlyLoadedRecordsWhenAllSelected = (
  recordIndexId?: string,
) => {
  const hasUserSelectedAllRecords = useAtomComponentStateCallbackState(
    hasUserSelectedAllRecordsComponentState,
    recordIndexId,
  );

  const isRecordSelectedFamilyState = useAtomComponentFamilyStateCallbackState(
    isRecordSelectedComponentFamilyState,
    recordIndexId,
  );

  const selectableRecordIds = useAtomComponentSelectorCallbackState(
    recordIndexSelectableRecordIdsComponentSelector,
    recordIndexId,
  );

  const recordIdsLoadedUnderSelectAll = useAtomComponentStateCallbackState(
    recordIdsLoadedUnderSelectAllComponentState,
    recordIndexId,
  );

  const store = useStore();

  const selectNewlyLoadedRecordsWhenAllSelected = useCallback(
    (loadedRecordIds: string[]) => {
      if (!store.get(hasUserSelectedAllRecords)) {
        return;
      }

      const alreadyLoadedRecordIds = store.get(recordIdsLoadedUnderSelectAll);

      const newlyLoadedSelectableRecordIds = getNewlyLoadedSelectableRecordIds({
        alreadyLoadedRecordIds,
        loadedRecordIds,
        selectableRecordIds: store.get(selectableRecordIds),
      });

      for (const recordId of newlyLoadedSelectableRecordIds) {
        store.set(isRecordSelectedFamilyState(recordId), true);
      }

      const recordIdsLoadedUnderSelectAllAfterLoad = [
        ...new Set([...alreadyLoadedRecordIds, ...loadedRecordIds]),
      ];

      if (
        recordIdsLoadedUnderSelectAllAfterLoad.length !==
        alreadyLoadedRecordIds.length
      ) {
        store.set(
          recordIdsLoadedUnderSelectAll,
          recordIdsLoadedUnderSelectAllAfterLoad,
        );
      }
    },
    [
      hasUserSelectedAllRecords,
      isRecordSelectedFamilyState,
      recordIdsLoadedUnderSelectAll,
      selectableRecordIds,
      store,
    ],
  );

  return { selectNewlyLoadedRecordsWhenAllSelected };
};
