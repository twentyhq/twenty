import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { NO_RECORD_GROUP_FAMILY_KEY } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { RecordTableRowSortable } from '@/object-record/record-table/record-table-row/components/RecordTableRowSortable';
import { RecordTableStaticTr } from '@/object-record/record-table/record-table-row/components/RecordTableStaticTr';
import { recordTableRowIndexOfRecordComponentFamilySelector } from '@/object-record/record-table/states/selectors/recordTableRowIndexOfRecordComponentFamilySelector';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';

type RecordTableRowSortableWithoutRecordGroupProps = {
  recordId: string;
  children: ReactNode;
};

export const RecordTableRowSortableWithoutRecordGroup = ({
  recordId,
  children,
}: RecordTableRowSortableWithoutRecordGroupProps) => {
  const recordTableRowIndexOfRecord = useAtomComponentFamilySelectorValue(
    recordTableRowIndexOfRecordComponentFamilySelector,
    recordId,
  );

  if (!isDefined(recordTableRowIndexOfRecord)) {
    return (
      <RecordTableStaticTr recordId={recordId}>{children}</RecordTableStaticTr>
    );
  }

  return (
    <RecordTableRowSortable
      recordId={recordId}
      index={recordTableRowIndexOfRecord}
      droppableId={NO_RECORD_GROUP_FAMILY_KEY}
    >
      {children}
    </RecordTableRowSortable>
  );
};
