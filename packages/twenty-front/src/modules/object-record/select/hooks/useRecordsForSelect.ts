import { useIdentifierGqlFields } from '@/object-record/graphql/record-gql-fields/hooks/useIdentifierGqlFields';
import { isNonEmptyString } from '@sniptt/guards';

import { useGetObjectOrderByField } from '@/object-metadata/hooks/useGetObjectOrderByField';
import { useLabelIdentifierFieldMetadataItem } from '@/object-metadata/hooks/useLabelIdentifierFieldMetadataItem';
import { useMapToObjectRecordIdentifier } from '@/object-metadata/hooks/useMapToObjectRecordIdentifier';

import { DEFAULT_SEARCH_REQUEST_LIMIT } from '@/object-record/constants/DefaultSearchRequestLimit';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { type SelectableItem } from '@/object-record/select/types/SelectableItem';
import { makeAndFilterVariables } from '@/object-record/utils/makeAndFilterVariables';
import {
  type OrderBy,
  type RecordGqlOperationFilter,
} from 'twenty-shared/types';
import {
  isDefined,
  turnAnyFieldFilterIntoRecordGqlFilter,
} from 'twenty-shared/utils';

export const useRecordsForSelect = ({
  searchFilterText,
  sortOrder = 'AscNullsLast',
  selectedIds,
  limit,
  excludedRecordIds = [],
  objectNameSingular,
  allowRequestsToTwentyIcons,
  filter,
}: {
  searchFilterText: string;
  sortOrder?: OrderBy;
  selectedIds: string[];
  limit?: number;
  excludedRecordIds?: string[];
  objectNameSingular: string;
  allowRequestsToTwentyIcons: boolean;
  filter?: RecordGqlOperationFilter;
}) => {
  const { mapToObjectRecordIdentifier } = useMapToObjectRecordIdentifier({
    objectNameSingular,
    allowRequestsToTwentyIcons,
  });

  const { labelIdentifierFieldMetadataItem } =
    useLabelIdentifierFieldMetadataItem({ objectNameSingular });

  const { getObjectOrderByField } = useGetObjectOrderByField({
    objectNameSingular,
  });

  const orderByField = getObjectOrderByField(sortOrder);
  const identifierGqlFields = useIdentifierGqlFields({ objectNameSingular });
  const selectedIdsFilter = { id: { in: selectedIds } };

  const { loading: selectedRecordsLoading, records: selectedRecordsData } =
    useFindManyRecords({
      filter: makeAndFilterVariables([selectedIdsFilter, filter]),
      shouldIncludeTotalCount: false,
      orderBy: orderByField,
      objectNameSingular,
      recordGqlFields: identifierGqlFields,
      skip: !selectedIds.length,
    });

  const searchFilter =
    isNonEmptyString(searchFilterText) &&
    isDefined(labelIdentifierFieldMetadataItem)
      ? turnAnyFieldFilterIntoRecordGqlFilter({
          filterValue: searchFilterText,
          fields: [labelIdentifierFieldMetadataItem],
        }).recordGqlOperationFilter
      : undefined;

  const {
    loading: filteredSelectedRecordsLoading,
    records: filteredSelectedRecordsData,
  } = useFindManyRecords({
    filter: makeAndFilterVariables([searchFilter, selectedIdsFilter, filter]),
    shouldIncludeTotalCount: false,
    orderBy: orderByField,
    objectNameSingular,
    recordGqlFields: identifierGqlFields,
    skip: !selectedIds.length,
  });

  const notFilterIds = [...selectedIds, ...excludedRecordIds];
  const notFilter = notFilterIds.length
    ? { not: { id: { in: notFilterIds } } }
    : undefined;
  const { loading: recordsToSelectLoading, records: recordsToSelectData } =
    useFindManyRecords({
      filter: makeAndFilterVariables([searchFilter, notFilter, filter]),
      shouldIncludeTotalCount: false,
      limit: limit ?? DEFAULT_SEARCH_REQUEST_LIMIT,
      orderBy: orderByField,
      objectNameSingular,
      recordGqlFields: identifierGqlFields,
    });

  return {
    selectedRecords: selectedRecordsData
      .map(mapToObjectRecordIdentifier)
      .map((record) => ({
        ...record,
        isSelected: true,
      })) as SelectableItem[],
    filteredSelectedRecords: filteredSelectedRecordsData
      .map(mapToObjectRecordIdentifier)
      .map((record) => ({
        ...record,
        isSelected: true,
      })) as SelectableItem[],
    recordsToSelect: recordsToSelectData
      .map(mapToObjectRecordIdentifier)
      .map((record) => ({
        ...record,
        isSelected: false,
      })) as SelectableItem[],
    loading:
      recordsToSelectLoading ||
      filteredSelectedRecordsLoading ||
      selectedRecordsLoading,
  };
};
