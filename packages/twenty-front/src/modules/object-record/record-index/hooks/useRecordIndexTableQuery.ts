import { StandardObjectNameSingular } from 'twenty-shared/types';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useRelevantRecordsGqlFields } from '@/object-record/record-field/hooks/useRelevantRecordsGqlFields';
import { useFindManyRecordIndexTableParams } from '@/object-record/record-index/hooks/useFindManyRecordIndexTableParams';
import { recordIndexListPinnedFieldMetadataIdComponentState } from '@/object-record/record-index/states/recordIndexListPinnedFieldMetadataIdComponentState';
import { recordIndexGroupFieldMetadataItemComponentState } from '@/object-record/record-index/states/recordIndexGroupFieldMetadataComponentState';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { ViewType } from '@/views/types/ViewType';

type UseRecordIndexTableQueryArgs = {
  objectNameSingular: string;
  additionalFieldMetadataIds?: string[];
};

export const useRecordIndexTableQuery = ({
  objectNameSingular,
  additionalFieldMetadataIds = [],
}: UseRecordIndexTableQueryArgs) => {
  const params = useFindManyRecordIndexTableParams(objectNameSingular);

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const recordIndexViewType = useAtomComponentStateValue(
    recordIndexViewTypeState,
  );
  const isInboxThreadList =
    objectNameSingular === StandardObjectNameSingular.InboxThread &&
    recordIndexViewType === ViewType.LIST;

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
    fetchPolicy: isInboxThreadList ? 'network-only' : undefined,
    recordGqlFields,
    shouldIncludeTotalCount: false,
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
