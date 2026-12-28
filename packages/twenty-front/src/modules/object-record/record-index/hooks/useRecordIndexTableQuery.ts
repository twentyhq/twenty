import { StandardObjectNameSingular } from 'twenty-shared/types';
import { deepMerge, isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { objectMetadataItemsByIdMapSelector } from '@/object-metadata/states/objectMetadataItemsByIdMapSelector';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useRelevantRecordsGqlFields } from '@/object-record/record-field/hooks/useRelevantRecordsGqlFields';
import { getRecordFilterRelationDependencies } from '@/object-record/record-filter/utils/getRecordFilterRelationDependencies';
import { useFindManyRecordIndexTableParams } from '@/object-record/record-index/hooks/useFindManyRecordIndexTableParams';
import { recordIndexListPinnedFieldMetadataIdComponentState } from '@/object-record/record-index/states/recordIndexListPinnedFieldMetadataIdComponentState';
import { recordIndexGroupFieldMetadataItemComponentState } from '@/object-record/record-index/states/recordIndexGroupFieldMetadataComponentState';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { ViewType } from '@/views/types/ViewType';

type UseRecordIndexTableQueryArgs = {
  objectNameSingular: string;
};

export const useRecordIndexTableQuery = ({
  objectNameSingular,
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

  const objectMetadataItemsByIdMap = useAtomStateValue(
    objectMetadataItemsByIdMapSelector,
  );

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
    ],
  });

  const filterRelationDependencies =
    recordIndexViewType === ViewType.LIST
      ? getRecordFilterRelationDependencies({
          filter: params.filter,
          objectMetadataItem,
          objectMetadataItemsByIdMap,
          selectedRecordGqlFields: recordGqlFields,
        })
      : undefined;
  const isListFilteredThroughRelation = isNonEmptyArray(
    filterRelationDependencies?.subscriptions,
  );
  const gqlFieldsNeededByFilter =
    filterRelationDependencies?.gqlFieldsNeededByFilter;
  const recordGqlFieldsWithFilterFields =
    isListFilteredThroughRelation && isDefined(gqlFieldsNeededByFilter)
      ? deepMerge(recordGqlFields, gqlFieldsNeededByFilter)
      : recordGqlFields;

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
    recordGqlFields: recordGqlFieldsWithFilterFields,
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
