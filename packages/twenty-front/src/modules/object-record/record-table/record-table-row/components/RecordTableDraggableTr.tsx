import { type ReactNode, useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { RecordGroupContext } from '@/object-record/record-group/states/context/RecordGroupContext';
import { RecordTableRowSortableInRecordGroup } from '@/object-record/record-table/record-table-row/components/RecordTableRowSortableInRecordGroup';
import { RecordTableRowSortableWithoutRecordGroup } from '@/object-record/record-table/record-table-row/components/RecordTableRowSortableWithoutRecordGroup';

type RecordTableDraggableTrProps = {
  recordId: string;
  children: ReactNode;
};

export const RecordTableDraggableTr = ({
  recordId,
  children,
}: RecordTableDraggableTrProps) => {
  const { recordGroupId } = useContext(RecordGroupContext);

  if (isDefined(recordGroupId)) {
    return (
      <RecordTableRowSortableInRecordGroup
        recordId={recordId}
        recordGroupId={recordGroupId}
      >
        {children}
      </RecordTableRowSortableInRecordGroup>
    );
  }

  return (
    <RecordTableRowSortableWithoutRecordGroup recordId={recordId}>
      {children}
    </RecordTableRowSortableWithoutRecordGroup>
  );
};
