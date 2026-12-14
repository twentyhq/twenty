import { useStore } from 'jotai';
import { useSearchParams } from 'react-router-dom';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { useFiltersFromQueryParams } from '@/views/hooks/internal/useFiltersFromQueryParams';
import { useHasFiltersInQueryParams } from '@/views/hooks/internal/useHasFiltersInQueryParams';
import { useSortsFromQueryParams } from '@/views/hooks/internal/useSortsFromQueryParams';
import { useMapViewFiltersToFilters } from '@/views/hooks/useMapViewFiltersToFilters';

const RECORD_INDEX_QUERY_PARAM_PREFIXES = [
  'filter[',
  'filterDisplayValue[',
  'filterGroup[',
  'sort[',
];

export const useApplyQueryParamsToRecordIndexStates = () => {
  const store = useStore();
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    hasSortsQueryParams,
    getSortsFromQueryParams,
    objectMetadataItem: queryParamsObjectMetadataItem,
  } = useSortsFromQueryParams();
  const { hasFiltersQueryParams } = useHasFiltersInQueryParams();
  const { getFiltersFromQueryParams, getFilterGroupsFromQueryParams } =
    useFiltersFromQueryParams();
  const { mapViewFiltersToRecordFilters } = useMapViewFiltersToFilters();

  const hasRecordIndexQueryParams =
    hasSortsQueryParams || hasFiltersQueryParams;

  const applyQueryParamsToRecordIndexStates = (
    objectMetadataItemId: string,
  ) => {
    if (
      !hasRecordIndexQueryParams ||
      queryParamsObjectMetadataItem.id !== objectMetadataItemId
    ) {
      return;
    }

    const recordSorts = getSortsFromQueryParams();
    const filterGroupsFromQueryParams = getFilterGroupsFromQueryParams();
    const recordFilters = [
      ...filterGroupsFromQueryParams.recordFilters,
      ...mapViewFiltersToRecordFilters(getFiltersFromQueryParams()),
    ];

    if (isNonEmptyArray(recordSorts)) {
      store.set(
        currentRecordSortsComponentState.atomFamily({
          instanceId: recordIndexId,
        }),
        recordSorts,
      );
    }

    if (isNonEmptyArray(filterGroupsFromQueryParams.recordFilterGroups)) {
      store.set(
        currentRecordFilterGroupsComponentState.atomFamily({
          instanceId: recordIndexId,
        }),
        filterGroupsFromQueryParams.recordFilterGroups,
      );
    }

    if (isNonEmptyArray(recordFilters)) {
      store.set(
        currentRecordFiltersComponentState.atomFamily({
          instanceId: recordIndexId,
        }),
        recordFilters,
      );
    }

    const searchParamsWithoutRecordIndexParams = new URLSearchParams(
      searchParams,
    );

    for (const key of Array.from(searchParamsWithoutRecordIndexParams.keys())) {
      if (
        RECORD_INDEX_QUERY_PARAM_PREFIXES.some((prefix) =>
          key.startsWith(prefix),
        )
      ) {
        searchParamsWithoutRecordIndexParams.delete(key);
      }
    }

    setSearchParams(searchParamsWithoutRecordIndexParams, { replace: true });
  };

  return { hasRecordIndexQueryParams, applyQueryParamsToRecordIndexStates };
};
