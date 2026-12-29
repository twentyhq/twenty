import { RecordListComponentInstanceContext } from '@/object-record/record-list/states/contexts/RecordListComponentInstanceContext';
import { focusedRecordListRowRecordIdComponentState } from '@/object-record/record-list/states/focusedRecordListRowRecordIdComponentState';
import { getRecordListRowElementId } from '@/object-record/record-list/utils/getRecordListRowElementId';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const RecordListScrollToFocusedRowEffect = () => {
  const recordListId = useAvailableComponentInstanceIdOrThrow(
    RecordListComponentInstanceContext,
  );

  const focusedRecordListRowRecordId = useAtomComponentStateValue(
    focusedRecordListRowRecordIdComponentState,
  );

  useEffect(() => {
    if (!isDefined(focusedRecordListRowRecordId)) {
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
  }, [recordListId, focusedRecordListRowRecordId]);

  return null;
};
