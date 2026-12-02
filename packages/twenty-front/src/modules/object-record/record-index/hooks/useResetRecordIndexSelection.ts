import { mainRecordIndexIdComponentSelector } from '@/object-record/record-index/states/selectors/mainRecordIndexIdComponentSelector';
import { useResetRecordSelectionAtIndex } from '@/object-record/record-selection/hooks/useResetRecordSelectionAtIndex';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useResetRecordIndexSelection = () => {
  const store = useStore();
  const resetRecordSelectionAtIndex = useResetRecordSelectionAtIndex();

  const resetRecordIndexSelection = useCallback(
    (contextStoreInstanceId: string) => {
      const recordIndexId = store.get(
        mainRecordIndexIdComponentSelector.selectorFamily({
          instanceId: contextStoreInstanceId,
        }),
      );

      if (isDefined(recordIndexId)) {
        resetRecordSelectionAtIndex(recordIndexId);
      }
    },
    [resetRecordSelectionAtIndex, store],
  );

  return { resetRecordIndexSelection };
};
