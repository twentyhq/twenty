import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { mainRecordIndexIdComponentSelector } from '@/object-record/record-index/states/selectors/mainRecordIndexIdComponentSelector';
import { useResetRecordSelectionAtIndex } from '@/object-record/record-selection/hooks/useResetRecordSelectionAtIndex';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { recordIndexAllRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { ViewType } from '@/views/types/ViewType';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useSelectFirstRecordForEditMode = (
  contextStoreInstanceId: string,
) => {
  const store = useStore();
  const resetRecordSelectionAtIndex = useResetRecordSelectionAtIndex();

  return useCallback(() => {
    const scope = { instanceId: contextStoreInstanceId };
    const currentViewId = store.get(
      contextStoreCurrentViewIdComponentState.atomFamily(scope),
    );
    const recordIndexId = store.get(
      mainRecordIndexIdComponentSelector.selectorFamily(scope),
    );

    if (!isDefined(currentViewId) || !isDefined(recordIndexId)) {
      return;
    }

    resetRecordSelectionAtIndex(recordIndexId);

    const viewType = store.get(
      recordIndexViewTypeState.atomFamily({ instanceId: recordIndexId }),
    );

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
  }, [store, contextStoreInstanceId, resetRecordSelectionAtIndex]);
};
