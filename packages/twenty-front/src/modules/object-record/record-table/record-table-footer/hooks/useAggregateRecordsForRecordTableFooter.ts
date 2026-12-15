import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { useAggregateRecords } from '@/object-record/hooks/useAggregateRecords';
import { transformAggregateRawValueIntoAggregateDisplayValue } from '@/object-record/record-aggregate/utils/transformAggregateRawValueIntoAggregateDisplayValue';
import { RecordFieldColumnKindsContext } from '@/object-record/record-column-scope/contexts/RecordFieldColumnKindsContext';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { useFilterValueDependencies } from '@/object-record/record-filter/hooks/useFilterValueDependencies';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useRecordGroupFilter } from '@/object-record/record-group/hooks/useRecordGroupFilter';
import { getRecordAggregateDisplayLabel } from '@/object-record/record-index/utils/getRecordndexAggregateDisplayLabel';
import { useListenToJunctionRecordOperation } from '@/object-record/record-table-widget/hooks/useListenToJunctionRecordOperation';
import { useRecordTableContextOrThrow } from '@/object-record/record-table/contexts/RecordTableContext';
import { createRecordTableFooterAggregatesAtom } from '@/object-record/record-table/record-table-footer/states/createRecordTableFooterAggregatesAtom';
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

  const { data, loading, refetch } = useAggregateRecords({
    objectNameSingular: objectMetadataItem.nameSingular,
    recordGqlFieldsAggregate,
    shouldReturnPartialData: true,
    filter: combineFilters([
      requestFilters,
      recordGroupFilter,
      anyFieldFilter,
      currentViewPresetFilterAsRecordGqlOperationFilter,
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

    const aggregateRawValue = data[fieldName]?.[aggregateOperation];
    const aggregateValue = transformAggregateRawValueIntoAggregateDisplayValue({
      aggregateFieldMetadataItem,
      aggregateOperation,
      aggregateRawValue,
      dateFormat,
      localeCatalog: dateLocale.localeCatalog,
      timeFormat,
      timeZone,
      numberFormat,
    });

    const { aggregateLabel } = getRecordAggregateDisplayLabel({
      aggregateFieldMetadataItem,
      aggregateOperation,
    });

    return {
      aggregateValue,
      aggregateLabel,
      isLoading: loading && aggregateRawValue === undefined,
    };
  };

  return { getColumnAggregate };
};
