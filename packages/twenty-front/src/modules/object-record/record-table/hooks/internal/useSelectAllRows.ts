import { useStore } from 'jotai';
import { useCallback } from 'react';

import { recordIndexAllRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { useSelectAllRecords } from '@/object-record/record-selection/hooks/useSelectAllRecords';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { recordIdsLoadedUnderSelectAllComponentState } from '@/object-record/record-selection/states/recordIdsLoadedUnderSelectAllComponentState';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

export const useSelectAllRows = (recordTableId?: string) => {
  const { selectAllRecords } = useSelectAllRecords(recordTableId);

  const hasUserSelectedAllRecords = useAtomComponentStateCallbackState(
    hasUserSelectedAllRecordsComponentState,
    recordTableId,
  );

  const recordIdsLoadedUnderSelectAll = useAtomComponentStateCallbackState(
    recordIdsLoadedUnderSelectAllComponentState,
    recordTableId,
  );

  const recordIndexAllRecordIds = useAtomComponentSelectorCallbackState(
    recordIndexAllRecordIdsComponentSelector,
    recordTableId,
  );

  const store = useStore();

  const selectAllRows = useCallback(() => {
    if (selectAllRecords()) {
      store.set(hasUserSelectedAllRecords, true);
      store.set(
        recordIdsLoadedUnderSelectAll,
        store.get(recordIndexAllRecordIds),
      );
    }
  }, [
    selectAllRecords,
    hasUserSelectedAllRecords,
    recordIdsLoadedUnderSelectAll,
    recordIndexAllRecordIds,
    store,
  ]);

  return {
    selectAllRows,
  };
};
