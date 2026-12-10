import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { recordIndexSelectableRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexSelectableRecordIdsComponentSelector';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { recordIdsSelectedBySelectAllComponentState } from '@/object-record/record-selection/states/recordIdsSelectedBySelectAllComponentState';
import { getLoadedRecordIdsToSelectUnderSelectAll } from '@/object-record/record-selection/utils/getLoadedRecordIdsToSelectUnderSelectAll';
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

  const recordIdsSelectedBySelectAll = useAtomComponentStateCallbackState(
    recordIdsSelectedBySelectAllComponentState,
    recordIndexId,
  );

  const store = useStore();

  const selectNewlyLoadedRecordsWhenAllSelected = useCallback(
    (loadedRecordIds: string[]) => {
      if (!store.get(hasUserSelectedAllRecords)) {
        return;
      }

      const recordIdsSelectedBySelectAllBeforeLoad = store.get(
        recordIdsSelectedBySelectAll,
      );

      const recordIdsToSelect = getLoadedRecordIdsToSelectUnderSelectAll({
        recordIdsSelectedBySelectAll: recordIdsSelectedBySelectAllBeforeLoad,
        loadedRecordIds,
        selectableRecordIds: store.get(selectableRecordIds),
      });

      if (!isNonEmptyArray(recordIdsToSelect)) {
        return;
      }

      for (const recordId of recordIdsToSelect) {
        store.set(isRecordSelectedFamilyState(recordId), true);
      }

      store.set(recordIdsSelectedBySelectAll, [
        ...recordIdsSelectedBySelectAllBeforeLoad,
        ...recordIdsToSelect,
      ]);
    },
    [
      hasUserSelectedAllRecords,
      isRecordSelectedFamilyState,
      recordIdsSelectedBySelectAll,
      selectableRecordIds,
      store,
    ],
  );

  return { selectNewlyLoadedRecordsWhenAllSelected };
};
