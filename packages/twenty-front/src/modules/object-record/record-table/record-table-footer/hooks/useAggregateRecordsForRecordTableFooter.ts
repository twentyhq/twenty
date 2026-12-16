import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { useAggregateRecords } from '@/object-record/hooks/useAggregateRecords';
import { RecordFieldColumnKindsContext } from '@/object-record/record-column-scope/contexts/RecordFieldColumnKindsContext';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { useFilterValueDependencies } from '@/object-record/record-filter/hooks/useFilterValueDependencies';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useRecordGroupFilter } from '@/object-record/record-group/hooks/useRecordGroupFilter';
import { useListenToJunctionRecordOperation } from '@/object-record/record-table-widget/hooks/useListenToJunctionRecordOperation';
import { useRecordTableContextOrThrow } from '@/object-record/record-table/contexts/RecordTableContext';
import { createRecordTableFooterAggregatesAtom } from '@/object-record/record-table/record-table-footer/states/createRecordTableFooterAggregatesAtom';
import { getRecordTableFooterAggregateDisplay } from '@/object-record/record-table/record-table-footer/utils/getRecordTableFooterAggregateDisplay';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { UserContext } from '@/users/contexts/UserContext';
import { useAtomValue } from 'jotai';
import { useContext, useMemo } from 'react';
import {
  combineFilters,
  computeRecordGqlOperationFilter,
  isDefined,
  turnAnyFieldFilterIntoRecordGqlFilter,
} from 'twenty-shared/utils';
import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { useRecordIndexAdditionalFilter } from '@/object-record/record-index/hooks/useRecordIndexAdditionalFilter';
import { useCurrentViewPresetFilterAsRecordGqlOperationFilter } from '@/views/hooks/useCurrentViewPresetFilterAsRecordGqlOperationFilter';

export const useAggregateRecordsForRecordTableFooter = () => {
  const { objectMetadataItem, visibleRecordFields } =
    useRecordTableContextOrThrow();
  const { recordGroupFilter } = useRecordGroupFilter(objectMetadataItem.fields);

  const { numberFormat } = useNumberFormat();

  const currentRecordFilterGroups = useAtomComponentStateValue(
    currentRecordFilterGroupsComponentState,
  );

  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  const dateLocale = useAtomStateValue(dateLocaleState);

  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );

  const { filterValueDependencies } = useFilterValueDependencies();

  const requestFilters = computeRecordGqlOperationFilter({
    fieldMetadataItems: flattenedFieldMetadataItems,
    filterValueDependencies,
    recordFilterGroups: currentRecordFilterGroups,
    recordFilters: currentRecordFilters,
  });

  const columnKindByRecordFieldId = useContext(RecordFieldColumnKindsContext);
  const footerAggregatesAtom = useMemo(
    () =>
      createRecordTableFooterAggregatesAtom({
        visibleRecordFields,
        readableFields: objectMetadataItem.readableFields,
        columnKindByRecordFieldId,
      }),
    [
      visibleRecordFields,
      objectMetadataItem.readableFields,
      columnKindByRecordFieldId,
    ],
  );
  const { recordGqlFieldsAggregate, aggregateByViewFieldId } =
    useAtomValue(footerAggregatesAtom);

  const anyFieldFilterValue = useAtomComponentStateValue(
    anyFieldFilterValueComponentState,
  );

  const { recordGqlOperationFilter: anyFieldFilter } =
    turnAnyFieldFilterIntoRecordGqlFilter({
      fields: objectMetadataItem.readableFields,
      filterValue: anyFieldFilterValue,
    });

  const currentViewPresetFilterAsRecordGqlOperationFilter =
    useCurrentViewPresetFilterAsRecordGqlOperationFilter();

  const additionalFilter = useRecordIndexAdditionalFilter();

  const { data, loading, refetch } = useAggregateRecords({
    objectNameSingular: objectMetadataItem.nameSingular,
    recordGqlFieldsAggregate,
    shouldReturnPartialData: true,
    filter: combineFilters([
      requestFilters,
      recordGroupFilter,
      anyFieldFilter,
      currentViewPresetFilterAsRecordGqlOperationFilter,
      additionalFilter,
    ]),
    skip: aggregateByViewFieldId.size === 0,
  });

  useListenToJunctionRecordOperation({
    onJunctionRecordOperation: () => {
      if (aggregateByViewFieldId.size > 0) {
        void refetch();
      }
    },
  });

  const { dateFormat, timeFormat, timeZone } = useContext(UserContext);

  const getColumnAggregate = (viewFieldId: string) => {
    const aggregate = aggregateByViewFieldId.get(viewFieldId);

    if (!isDefined(aggregate)) {
      return;
    }

    const { aggregateFieldMetadataItem, aggregateOperation, fieldName } =
      aggregate;

    return getRecordTableFooterAggregateDisplay({
      aggregateFieldMetadataItem,
      aggregateOperation,
      aggregateRawValue: data[fieldName]?.[aggregateOperation],
      isQueryLoading: loading,
      dateFormat,
      localeCatalog: dateLocale.localeCatalog,
      timeFormat,
      timeZone,
      numberFormat,
    });
  };

  return { getColumnAggregate };
};
