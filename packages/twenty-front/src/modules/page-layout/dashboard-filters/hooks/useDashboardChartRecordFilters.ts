import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useDashboardChartFilterValues } from '@/page-layout/dashboard-filters/hooks/useDashboardChartFilterValues';
import { buildDashboardChartRecordFilters } from '@/page-layout/dashboard-filters/utils/buildDashboardChartRecordFilters';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useMemo } from 'react';

export const useDashboardChartRecordFilters = ({
  widgetId,
  fieldMetadataItems,
}: {
  widgetId: string;
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'type' | 'isActive'>[];
}) => {
  const chartFilterValues = useDashboardChartFilterValues(widgetId);
  const { userTimezone } = useUserTimezone();

  return useMemo(
    () =>
      buildDashboardChartRecordFilters({
        filterValues: chartFilterValues,
        fieldMetadataItems,
        timeZone: userTimezone,
      }),
    [chartFilterValues, fieldMetadataItems, userTimezone],
  );
};
