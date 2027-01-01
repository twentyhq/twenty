import { type RecordListRowFocusDirection } from '@/object-record/record-list/types/RecordListRowFocusDirection';
import { isDefined } from 'twenty-shared/utils';

export const getRecordListRowRecordIdToFocus = ({
  recordIds,
  focusedRecordId,
  direction,
}: {
  recordIds: string[];
  focusedRecordId: string | null;
  direction: RecordListRowFocusDirection;
}): string | undefined => {
  const focusedRecordIndex = isDefined(focusedRecordId)
    ? recordIds.indexOf(focusedRecordId)
    : -1;

  if (focusedRecordIndex === -1) {
    return recordIds.at(0);
  }

  const recordIndexToFocus =
    direction === 'up' ? focusedRecordIndex - 1 : focusedRecordIndex + 1;

  return recordIds[
    Math.min(Math.max(recordIndexToFocus, 0), recordIds.length - 1)
  ];
};
