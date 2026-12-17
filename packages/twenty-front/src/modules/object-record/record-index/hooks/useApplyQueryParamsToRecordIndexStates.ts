import { useStore } from 'jotai';
import { useSearchParams } from 'react-router-dom';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { useRecordIndexViewScopeAtom } from '@/object-record/record-index/hooks/useRecordIndexViewScopeAtom';
import { getEditableRecordFilters } from '@/object-record/record-filter/utils/getEditableRecordFilters';
import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { removeRecordIndexQueryParams } from '@/object-record/record-index/utils/removeRecordIndexQueryParams';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { useFiltersFromQueryParams } from '@/views/hooks/internal/useFiltersFromQueryParams';
import { useHasFiltersInQueryParams } from '@/views/hooks/internal/useHasFiltersInQueryParams';
import { useSortsFromQueryParams } from '@/views/hooks/internal/useSortsFromQueryParams';
import { mapViewFiltersToFilters } from '@/views/utils/mapViewFiltersToFilters';

export const useApplyQueryParamsToRecordIndexStates = () => {
  const store = useStore();
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const [searchParams, setSearchParams] = useSearchParams();
  const viewScopeAtom = useRecordIndexViewScopeAtom();

  const {
    hasSortsQueryParams,
    getSortsFromQueryParams,
    objectMetadataItem: queryParamsObjectMetadataItem,
  } = useSortsFromQueryParams();
  const { hasFiltersQueryParams } = useHasFiltersInQueryParams();
  const { getFiltersFromQueryParams, getFilterGroupsFromQueryParams } =
    useFiltersFromQueryParams();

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
    const { recordFilters, recordFilterGroups } = getEditableRecordFilters({
      recordFilters: [
        ...filterGroupsFromQueryParams.recordFilters,
        ...mapViewFiltersToFilters(
          getFiltersFromQueryParams(),
          store.get(flattenedFieldMetadataItemsSelector.atom),
        ),
      ],
      recordFilterGroups: filterGroupsFromQueryParams.recordFilterGroups,
      reservedFieldMetadataId:
        store.get(viewScopeAtom)?.reservedFieldMetadataId,
    });

    if (isNonEmptyArray(recordSorts)) {
      store.set(
        currentRecordSortsComponentState.atomFamily({
          instanceId: recordIndexId,
        }),
        recordSorts,
      );
    }

    if (isNonEmptyArray(recordFilterGroups)) {
      store.set(
        currentRecordFilterGroupsComponentState.atomFamily({
          instanceId: recordIndexId,
        }),
        recordFilterGroups,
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

    setSearchParams(removeRecordIndexQueryParams(searchParams), {
      replace: true,
    });
  };

  return { hasRecordIndexQueryParams, applyQueryParamsToRecordIndexStates };
};
