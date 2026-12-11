import { useStore } from 'jotai';
import { useCallback } from 'react';

import { recordIndexSelectableRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexSelectableRecordIdsComponentSelector';
import { useSelectAllRecords } from '@/object-record/record-selection/hooks/useSelectAllRecords';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { recordIdsSelectedBySelectAllComponentState } from '@/object-record/record-selection/states/recordIdsSelectedBySelectAllComponentState';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';

export const useSelectAllRows = (recordTableId?: string) => {
  const { selectAllRecords } = useSelectAllRecords(recordTableId);

  const hasUserSelectedAllRecords = useAtomComponentStateCallbackState(
    hasUserSelectedAllRecordsComponentState,
    recordTableId,
  );

  const recordIdsSelectedBySelectAll = useAtomComponentStateCallbackState(
    recordIdsSelectedBySelectAllComponentState,
    recordTableId,
  );

  const selectableRecordIds = useAtomComponentSelectorCallbackState(
    recordIndexSelectableRecordIdsComponentSelector,
    recordTableId,
  );

  const store = useStore();

  const selectAllRows = useCallback(() => {
    if (selectAllRecords()) {
      store.set(hasUserSelectedAllRecords, true);
      store.set(recordIdsSelectedBySelectAll, store.get(selectableRecordIds));
    }
  }, [
    selectAllRecords,
    hasUserSelectedAllRecords,
    recordIdsSelectedBySelectAll,
    selectableRecordIds,
    store,
  ]);

  return {
    selectAllRows,
  };
};
