import { RecordDragEndDropZone } from '@/object-record/record-drag/components/RecordDragEndDropZone';
import { RecordGroupContext } from '@/object-record/record-group/states/context/RecordGroupContext';
import { NO_RECORD_GROUP_FAMILY_KEY } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { RecordListAddNew } from '@/object-record/record-list/components/RecordListAddNew';
import { RecordListDraggableRow } from '@/object-record/record-list/components/RecordListDraggableRow';
import { RecordListFetchMoreTrigger } from '@/object-record/record-list/components/RecordListFetchMoreTrigger';
import { RECORD_LIST_ROW_DND_TYPE } from '@/object-record/record-list/constants/RecordListRowDndType';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

type RecordListRecordsProps = {
  records: ObjectRecord[];
  loading: boolean;
  hasNextPage: boolean;
  fetchMoreRecords: () => void;
};

export const RecordListRecords = ({
  records,
  loading,
  hasNextPage,
  fetchMoreRecords,
}: RecordListRecordsProps) => {
  const { recordGroupId } = useContext(RecordGroupContext);

  const droppableId = isDefined(recordGroupId)
    ? recordGroupId
    : NO_RECORD_GROUP_FAMILY_KEY;

  return (
    <>
      {records.map((record, index) => (
        <RecordListDraggableRow
          key={record.id}
          recordId={record.id}
          index={index}
          droppableId={droppableId}
        />
      ))}
      {hasNextPage && !loading && (
        <RecordListFetchMoreTrigger
          isListEmpty={records.length === 0}
          fetchMoreRecords={fetchMoreRecords}
        />
      )}
      <RecordDragEndDropZone
        droppableId={droppableId}
        dndType={RECORD_LIST_ROW_DND_TYPE}
        index={records.length}
        contentInset="var(--record-list-control-inset, 0px)"
      >
        {(!loading || records.length > 0) && <RecordListAddNew />}
      </RecordDragEndDropZone>
    </>
  );
};
