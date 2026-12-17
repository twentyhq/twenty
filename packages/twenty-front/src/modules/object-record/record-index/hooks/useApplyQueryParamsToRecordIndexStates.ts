import { useStore } from 'jotai';
import { useContext } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { InboxViewContext } from '@/inbox/contexts/InboxViewContext';
import { getInboxViewChannelFilter } from '@/inbox/utils/getInboxViewChannelFilter';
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
  const channelFilter = useContext(InboxViewContext)?.channelFilter;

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
    const viewFilters = getFiltersFromQueryParams();
    const channelOverride = isDefined(channelFilter)
      ? getInboxViewChannelFilter({
          viewFilters,
          channelFieldMetadataId: channelFilter.fieldMetadataId,
        })
      : undefined;
    const recordFilters = [
      ...filterGroupsFromQueryParams.recordFilters,
      ...mapViewFiltersToFilters(
        viewFilters.filter(
          (filter) => filter.id !== channelOverride?.filter.id,
        ),
        store.get(flattenedFieldMetadataItemsSelector.atom),
      ),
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

    setSearchParams(removeRecordIndexQueryParams(searchParams), {
      replace: true,
    });
  };

  return { hasRecordIndexQueryParams, applyQueryParamsToRecordIndexStates };
};
