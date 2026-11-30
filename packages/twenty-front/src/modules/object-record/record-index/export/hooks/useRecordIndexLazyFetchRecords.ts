import { type ObjectRecord } from '@/object-record/types/ObjectRecord';

import { contextStoreAnyFieldFilterValueComponentState } from '@/context-store/states/contextStoreAnyFieldFilterValueComponentState';
import { contextStoreFilterGroupsComponentState } from '@/context-store/states/contextStoreFilterGroupsComponentState';
import { contextStoreFiltersComponentState } from '@/context-store/states/contextStoreFiltersComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { computeContextStoreFilters } from '@/context-store/utils/computeContextStoreFilters';
import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useLazyFetchAllRecords } from '@/object-record/hooks/useLazyFetchAllRecords';
import { EXPORT_TABLE_DATA_DEFAULT_PAGE_SIZE } from '@/object-record/object-options-dropdown/constants/ExportTableDataDefaultPageSize';
import { useFilterValueDependencies } from '@/object-record/record-filter/hooks/useFilterValueDependencies';
import { useFindManyRecordIndexTableParams } from '@/object-record/record-index/hooks/useFindManyRecordIndexTableParams';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { ViewType } from '@/views/types/ViewType';
import { useCurrentViewPresetFilterAsRecordGqlOperationFilter } from '@/views/hooks/useCurrentViewPresetFilterAsRecordGqlOperationFilter';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useRecordIndexExportSelections } from '@/object-record/record-index/export/hooks/useRecordIndexExportSelections';
import { buildRecordExportSelectedFieldFinder } from '@/object-record/record-index/export/utils/buildRecordExportSelectedFieldFinder';
import { getRecordGqlFieldsFromRecordExportSelections } from '@/object-record/record-index/export/utils/getRecordGqlFieldsFromRecordExportSelections';
import {
  buildRecordExportFieldsFromSelection,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

export type UseRecordDataOptions = {
  delayMs: number;
  maximumRequests?: number;
  objectMetadataItem: EnrichedObjectMetadataItem;
  pageSize?: number;
  recordIndexId: string;
  callback: (data: {
    rows: ObjectRecord[];
    fields: ReturnType<typeof buildRecordExportFieldsFromSelection>;
  }) => void | Promise<void>;
  viewType?: ViewType;
  onMoreRecords?: () => Promise<void>;
  abortSignal?: AbortSignal;
};

export const useRecordIndexLazyFetchRecords = ({
  objectMetadataItem,
  delayMs,
  maximumRequests = 100,
  pageSize = EXPORT_TABLE_DATA_DEFAULT_PAGE_SIZE,
  recordIndexId,
  callback,
  viewType = ViewType.TABLE,
  onMoreRecords,
  abortSignal,
}: UseRecordDataOptions) => {
  const selections = useRecordIndexExportSelections({
    objectMetadataItem,
    recordIndexId,
    viewType,
  });

  const { objectMetadataItems } = useObjectMetadataItems();

  const contextStoreTargetedRecordsRule = useAtomComponentStateValue(
    contextStoreTargetedRecordsRuleComponentState,
  );

  const contextStoreFilters = useAtomComponentStateValue(
    contextStoreFiltersComponentState,
  );

  const contextStoreFilterGroups = useAtomComponentStateValue(
    contextStoreFilterGroupsComponentState,
  );

  const contextStoreAnyFieldFilterValue = useAtomComponentStateValue(
    contextStoreAnyFieldFilterValueComponentState,
  );

  const { filterValueDependencies } = useFilterValueDependencies();

  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );

  const findManyRecordsParams = useFindManyRecordIndexTableParams(
    objectMetadataItem.nameSingular,
    recordIndexId,
  );

  const isEmptySelection =
    contextStoreTargetedRecordsRule.mode === 'selection' &&
    contextStoreTargetedRecordsRule.selectedRecordIds.length === 0;

  const currentViewPresetFilterAsRecordGqlOperationFilter =
    useCurrentViewPresetFilterAsRecordGqlOperationFilter();

  const contextStoreFilter = computeContextStoreFilters({
    contextStoreTargetedRecordsRule,
    contextStoreFilters,
    contextStoreFilterGroups,
    objectMetadataItem,
    fieldMetadataItems: flattenedFieldMetadataItems,
    filterValueDependencies,
    contextStoreAnyFieldFilterValue,
    currentViewPresetFilterAsRecordGqlOperationFilter,
  });

  const queryFilter = isEmptySelection
    ? findManyRecordsParams.filter
    : contextStoreFilter;

  const fields = buildRecordExportFieldsFromSelection({
    selections,
    findField: buildRecordExportSelectedFieldFinder({
      objectMetadataItem,
      objectMetadataItems,
    }),
  });

  const { progress, isDownloading, fetchAllRecords, fetchFirstPage } =
    useLazyFetchAllRecords({
      ...findManyRecordsParams,
      recordGqlFields: getRecordGqlFieldsFromRecordExportSelections(selections),
      filter: queryFilter,
      limit: pageSize,
      delayMs,
      maximumRequests,
      fetchPolicy: isDefined(onMoreRecords) ? 'network-only' : undefined,
    });

  const getTableData = async () => {
    if (isDefined(onMoreRecords)) {
      const firstPage = await fetchFirstPage();

      if (abortSignal?.aborted) {
        return;
      }

      if (isDefined(firstPage.error)) {
        throw firstPage.error;
      }

      if (firstPage.hasNextPage) {
        await onMoreRecords();
      } else if (isNonEmptyArray(firstPage.records)) {
        await callback({ rows: firstPage.records, fields });
      }

      return;
    }

    const result = await fetchAllRecords();
    if (isNonEmptyArray(result)) {
      await callback({ rows: result, fields });
    }
  };

  return {
    progress,
    isDownloading,
    getTableData: getTableData,
  };
};
