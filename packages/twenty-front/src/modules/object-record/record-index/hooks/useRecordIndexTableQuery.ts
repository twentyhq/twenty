import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useRelevantRecordsGqlFields } from '@/object-record/record-field/hooks/useRelevantRecordsGqlFields';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useFindManyRecordIndexTableParams } from '@/object-record/record-index/hooks/useFindManyRecordIndexTableParams';
import { recordIndexListPinnedFieldMetadataIdComponentState } from '@/object-record/record-index/states/recordIndexListPinnedFieldMetadataIdComponentState';
import { recordIndexGroupFieldMetadataItemComponentState } from '@/object-record/record-index/states/recordIndexGroupFieldMetadataComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

type UseRecordIndexTableQueryArgs = {
  objectNameSingular: string;
  additionalFieldMetadataIds?: string[];
};

export const useRecordIndexTableQuery = ({
  objectNameSingular,
  additionalFieldMetadataIds = [],
}: UseRecordIndexTableQueryArgs) => {
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const params = useFindManyRecordIndexTableParams(objectNameSingular);

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const recordIndexGroupFieldMetadataItem = useAtomComponentStateValue(
    recordIndexGroupFieldMetadataItemComponentState,
  );

  const recordIndexListPinnedFieldMetadataId = useAtomComponentStateValue(
    recordIndexListPinnedFieldMetadataIdComponentState,
  );

  const recordGqlFields = useRelevantRecordsGqlFields({
    objectMetadataItem,
    additionalFieldMetadataIds: [
      recordIndexGroupFieldMetadataItem?.id,
      recordIndexListPinnedFieldMetadataId,
      ...additionalFieldMetadataIds,
    ],
  });

  const {
    records,
    hasNextPage,
    queryIdentifier,
    loading,
    error,
    fetchMoreRecords,
    refetch,
  } = useFindManyRecords({
    ...params,
    recordGqlFields,
    recordIndexId,
    shouldIncludeTotalCount: false,
    shouldPreserveLoadedPages: true,
  });

  return {
    records,
    loading,
    error,
    hasNextPage,
    queryIdentifier,
    fetchMoreRecords,
    refetch,
  };
};
