import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useFilterValueDependencies } from '@/object-record/record-filter/hooks/useFilterValueDependencies';
import { useDashboardChartRecordFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardChartRecordFilters';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { computeRecordGqlOperationFilter } from 'twenty-shared/utils';

export const useDashboardWidgetRecordGqlOperationFilter = ({
  widgetId,
  fieldMetadataItems,
}: {
  widgetId: string;
  fieldMetadataItems: Pick<
    FieldMetadataItem,
    'id' | 'type' | 'isActive' | 'options'
  >[];
}) => {
  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );
  const { filterValueDependencies } = useFilterValueDependencies();

  const dashboardRecordFilters = useDashboardChartRecordFilters({
    widgetId,
    fieldMetadataItems,
  });

  return computeRecordGqlOperationFilter({
    fieldMetadataItems: flattenedFieldMetadataItems,
    filterValueDependencies,
    recordFilters: dashboardRecordFilters,
    recordFilterGroups: [],
  });
};
