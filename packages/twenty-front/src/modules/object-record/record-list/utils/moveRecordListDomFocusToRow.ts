import { getRecordListClickOutsideId } from '@/object-record/record-list/utils/getRecordListClickOutsideId';
import { getRecordListRowElementId } from '@/object-record/record-list/utils/getRecordListRowElementId';
import { isDefined } from 'twenty-shared/utils';

export const moveRecordListDomFocusToRow = ({
  recordListId,
  recordId,
}: {
  recordListId: string;
  recordId: string;
}) => {
  const recordListElement = document.querySelector(
    `[data-click-outside-id="${getRecordListClickOutsideId({ recordListId })}"]`,
  );

  if (
    !isDefined(recordListElement) ||
    !recordListElement.contains(document.activeElement)
  ) {
    return;
  }

  document
    .getElementById(getRecordListRowElementId({ recordListId, recordId }))
    ?.querySelector<HTMLElement>('[role="button"]')
    ?.focus({ preventScroll: true });
};
