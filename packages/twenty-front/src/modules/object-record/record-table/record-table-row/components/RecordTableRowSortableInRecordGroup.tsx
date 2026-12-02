import { isDefined } from 'twenty-shared/utils';

import { RecordTableRowSortable } from '@/object-record/record-table/record-table-row/components/RecordTableRowSortable';
import { recordGroupRowIndexOfRecordComponentFamilySelector } from '@/object-record/record-table/states/selectors/recordGroupRowIndexOfRecordComponentFamilySelector';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';

type RecordTableRowSortableInRecordGroupProps = {
  recordId: string;
  recordGroupId: string;
  isDragDisabled?: boolean;
  rowElement: HTMLDivElement | null;
  handleElement: Element | null;
};

export const RecordTableRowSortableInRecordGroup = ({
  recordId,
  recordGroupId,
  isDragDisabled,
  rowElement,
  handleElement,
}: RecordTableRowSortableInRecordGroupProps) => {
  const recordGroupRowIndexOfRecord = useAtomComponentFamilySelectorValue(
    recordGroupRowIndexOfRecordComponentFamilySelector,
    { recordGroupId, recordId },
  );

  if (!isDefined(recordGroupRowIndexOfRecord)) {
    return null;
  }

  return (
    <RecordTableRowSortable
      recordId={recordId}
      index={recordGroupRowIndexOfRecord}
      droppableId={recordGroupId}
      isDragDisabled={isDragDisabled}
      rowElement={rowElement}
      handleElement={handleElement}
    />
  );
};
