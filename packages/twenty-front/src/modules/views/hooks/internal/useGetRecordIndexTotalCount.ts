import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { useAggregateRecords } from '@/object-record/hooks/useAggregateRecords';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { useFilterValueDependencies } from '@/object-record/record-filter/hooks/useFilterValueDependencies';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useRecordIndexScopeFilter } from '@/object-record/record-index/hooks/useRecordIndexScopeFilter';
import { AggregateOperations } from '@/object-record/record-table/constants/AggregateOperations';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { type ViewCountFilters } from '@/views/types/ViewCountFilters';
import { getRecordGroupVisibilityFilters } from '@/views/utils/getRecordGroupVisibilityFilters';
import { mapViewFilterGroupsToRecordFilterGroups } from '@/views/utils/mapViewFilterGroupsToRecordFilterGroups';
import { mapViewFiltersToFilters } from '@/views/utils/mapViewFiltersToFilters';
import { turnViewPresetFilterIntoRecordGqlOperationFilter } from 'twenty-shared/ai';
import {
  combineFilters,
  computeRecordGqlOperationFilter,
  isDefined,
  turnAnyFieldFilterIntoRecordGqlFilter,
} from 'twenty-shared/utils';

export const useGetRecordIndexTotalCount = (savedView?: ViewCountFilters) => {
  const { currentView } = useGetCurrentViewOnly();
  const view = savedView ?? currentView;
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();

  const currentRecordFilterGroups = useAtomComponentStateValue(
    currentRecordFilterGroupsComponentState,
  );

  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  const { filterValueDependencies } = useFilterValueDependencies();

  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );

  const { recordFilters: recordGroupsVisibilityFilter, recordGroupGqlFilter } =
    getRecordGroupVisibilityFilters({
      view,
      fieldMetadataItems: flattenedFieldMetadataItems,
    });

  const recordFilters = isDefined(savedView)
    ? mapViewFiltersToFilters(
        savedView.viewFilters,
        flattenedFieldMetadataItems,
      )
    : currentRecordFilters;

  const computedFilter = computeRecordGqlOperationFilter({
    filterValueDependencies,
    recordFilters: [...recordFilters, ...recordGroupsVisibilityFilter],
    recordFilterGroups: isDefined(savedView)
      ? mapViewFilterGroupsToRecordFilterGroups(
          savedView.viewFilterGroups ?? [],
        )
      : currentRecordFilterGroups,
    fieldMetadataItems: flattenedFieldMetadataItems,
  });

  const anyFieldFilterValue = useAtomComponentStateValue(
    anyFieldFilterValueComponentState,
  );

  const { recordGqlOperationFilter: anyFieldFilter } =
    turnAnyFieldFilterIntoRecordGqlFilter({
      fields: objectMetadataItem.readableFields,
      filterValue: isDefined(savedView)
        ? (savedView.anyFieldFilterValue ?? '')
        : anyFieldFilterValue,
    });

  const presetFilter = turnViewPresetFilterIntoRecordGqlOperationFilter({
    presetFilter: view?.presetFilter,
    currentWorkspaceMemberId: filterValueDependencies.currentWorkspaceMemberId,
  });

  const scopeFilter = useRecordIndexScopeFilter();

  const { data, loading } = useAggregateRecords<{
    id: { COUNT: number };
  }>({
    objectNameSingular: objectMetadataItem.nameSingular,
    filter: combineFilters([
      computedFilter,
      recordGroupGqlFilter ?? {},
      anyFieldFilter,
      presetFilter,
      scopeFilter,
    ]),
    recordGqlFieldsAggregate: {
      id: [AggregateOperations.COUNT],
    },
  });

  const totalCount = data?.id?.COUNT;

  return {
    totalCount,
    loading,
  };
};
