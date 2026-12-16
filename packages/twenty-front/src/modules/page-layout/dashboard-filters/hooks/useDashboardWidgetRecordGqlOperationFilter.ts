import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { useFilterValueDependencies } from '@/object-record/record-filter/hooks/useFilterValueDependencies';
import { useDashboardChartRecordFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardChartRecordFilters';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { computeRecordGqlOperationFilter } from 'twenty-shared/utils';

export const useDashboardWidgetRecordGqlOperationFilter = (
  widgetId: string,
) => {
  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );
  const { filterValueDependencies } = useFilterValueDependencies();

  const dashboardRecordFilters = useDashboardChartRecordFilters({
    widgetId,
    fieldMetadataItems: flattenedFieldMetadataItems,
  });

  return computeRecordGqlOperationFilter({
    fieldMetadataItems: flattenedFieldMetadataItems,
    filterValueDependencies,
    recordFilters: dashboardRecordFilters,
    recordFilterGroups: [],
  });
};
