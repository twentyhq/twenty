import { useFocusedRecordListRow } from '@/object-record/record-list/hooks/useFocusedRecordListRow';
import { useEffect } from 'react';

export const RecordListRowFocusUnmountCleanupEffect = () => {
  const { unfocusRecordListRow } = useFocusedRecordListRow();

  useEffect(
    () => () => {
      unfocusRecordListRow();
    },
    [unfocusRecordListRow],
  );

  return null;
};
