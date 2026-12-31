import { isRecordIndexFocusRestoredWithoutScrollComponentState } from '@/object-record/record-index/states/isRecordIndexFocusRestoredWithoutScrollComponentState';
import { RecordListComponentInstanceContext } from '@/object-record/record-list/states/contexts/RecordListComponentInstanceContext';
import { focusedRecordListRowRecordIdComponentState } from '@/object-record/record-list/states/focusedRecordListRowRecordIdComponentState';
import { getRecordListRowElementId } from '@/object-record/record-list/utils/getRecordListRowElementId';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useStore } from 'jotai';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const RecordListScrollToFocusedRowEffect = () => {
  const recordListId = useAvailableComponentInstanceIdOrThrow(
    RecordListComponentInstanceContext,
  );

  const store = useStore();
  const isRecordIndexFocusRestoredWithoutScroll =
    useAtomComponentStateCallbackState(
      isRecordIndexFocusRestoredWithoutScrollComponentState,
      recordListId,
    );

  const focusedRecordListRowRecordIdAtom = useAtomComponentStateCallbackState(
    focusedRecordListRowRecordIdComponentState,
    recordListId,
  );

  const focusedRecordListRowRecordId = useAtomComponentStateValue(
    focusedRecordListRowRecordIdComponentState,
  );

  useEffect(() => {
    if (
      !isDefined(focusedRecordListRowRecordId) ||
      store.get(isRecordIndexFocusRestoredWithoutScroll)
    ) {
      return;
    }

    document
      .getElementById(
        getRecordListRowElementId({
          recordListId,
          recordId: focusedRecordListRowRecordId,
        }),
      )
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [
    recordListId,
    focusedRecordListRowRecordId,
    store,
    isRecordIndexFocusRestoredWithoutScroll,
  ]);

  useEffect(
    () =>
      store.sub(focusedRecordListRowRecordIdAtom, () =>
        store.set(isRecordIndexFocusRestoredWithoutScroll, false),
      ),
    [
      store,
      focusedRecordListRowRecordIdAtom,
      isRecordIndexFocusRestoredWithoutScroll,
    ],
  );

  return null;
};
