import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { RecordTableRowSortable } from '@/object-record/record-table/record-table-row/components/RecordTableRowSortable';
import { RecordTableStaticTr } from '@/object-record/record-table/record-table-row/components/RecordTableStaticTr';
import { recordGroupRowIndexOfRecordComponentFamilySelector } from '@/object-record/record-table/states/selectors/recordGroupRowIndexOfRecordComponentFamilySelector';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';

type RecordTableRowSortableInRecordGroupProps = {
  recordId: string;
  recordGroupId: string;
  children: ReactNode;
};

export const RecordTableRowSortableInRecordGroup = ({
  recordId,
  recordGroupId,
  children,
}: RecordTableRowSortableInRecordGroupProps) => {
  const recordGroupRowIndexOfRecord = useAtomComponentFamilySelectorValue(
    recordGroupRowIndexOfRecordComponentFamilySelector,
    { recordGroupId, recordId },
  );

  if (!isDefined(recordGroupRowIndexOfRecord)) {
    return (
      <RecordTableStaticTr recordId={recordId}>{children}</RecordTableStaticTr>
    );
  }

  return (
    <RecordTableRowSortable
      recordId={recordId}
      index={recordGroupRowIndexOfRecord}
      droppableId={recordGroupId}
    >
      {children}
    </RecordTableRowSortable>
  );
};
