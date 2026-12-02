import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { useResetRecordIndexSelection } from '@/object-record/record-index/hooks/useResetRecordIndexSelection';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { recordIndexAllRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { ViewType } from '@/views/types/ViewType';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useCommandMenuEditRecordSelection = () => {
  const store = useStore();
  const contextStoreInstanceId = useContextStoreInstanceId();
  const contextStoreNumberOfSelectedRecords = useAtomComponentStateValue(
    contextStoreNumberOfSelectedRecordsComponentState,
    contextStoreInstanceId,
  );
  const { recordIndexId, resetRecordIndexSelection } =
    useResetRecordIndexSelection(contextStoreInstanceId);

  const selectFirstRecordForEditMode = useCallback(() => {
    if (!isDefined(recordIndexId)) {
      return;
    }

    resetRecordIndexSelection();

    const viewType = store.get(
      recordIndexViewTypeState.atomFamily({ instanceId: recordIndexId }),
    );

    // Calendar keeps its own selection over its own records
    if (viewType !== ViewType.TABLE && viewType !== ViewType.KANBAN) {
      return;
    }

    const allRecordIds = store.get(
      recordIndexAllRecordIdsComponentSelector.selectorFamily({
        instanceId: recordIndexId,
      }),
    );

    const firstRecordId = allRecordIds[0];

    if (!isDefined(firstRecordId)) {
      return;
    }

    store.set(
      isRecordSelectedComponentFamilyState.atomFamily({
        instanceId: recordIndexId,
        familyKey: firstRecordId,
      }),
      true,
    );
  }, [store, recordIndexId, resetRecordIndexSelection]);

  return {
    selectFirstRecordForEditMode,
    resetRecordIndexSelection,
    isNoneSelected: contextStoreNumberOfSelectedRecords === 0,
  };
};
