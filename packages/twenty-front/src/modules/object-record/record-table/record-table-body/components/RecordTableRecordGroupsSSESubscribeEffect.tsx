import { useRefetchFindManyRecords } from '@/object-record/hooks/useRefetchFindManyRecords';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useRecordIndexGroupCommonQueryVariables } from '@/object-record/record-index/hooks/useRecordIndexGroupCommonQueryVariables';
import { useRecordTableContextOrThrow } from '@/object-record/record-table/contexts/RecordTableContext';
import { useListenToEventsForQuery } from '@/sse-db-event/hooks/useListenToEventsForQuery';

export const RecordTableRecordGroupsSSESubscribeEffect = () => {
  const { objectMetadataItem, recordIndexId } = useRecordIndexContextOrThrow();
  const { recordTableId } = useRecordTableContextOrThrow();
  const { combinedFiltersWithoutViewPresetFilter, orderBy } =
    useRecordIndexGroupCommonQueryVariables();

  const { refetchFindManyRecords } = useRefetchFindManyRecords({
    objectMetadataNamePlural: objectMetadataItem.namePlural,
    recordIndexId,
  });

  useListenToEventsForQuery({
    queryId: `record-table-record-groups-${recordTableId}`,
    operationSignature: {
      objectNameSingular: objectMetadataItem.nameSingular,
      variables: {
        filter: combinedFiltersWithoutViewPresetFilter,
        orderBy,
      },
    },
    onSseReconnected: refetchFindManyRecords,
  });

  return null;
};
