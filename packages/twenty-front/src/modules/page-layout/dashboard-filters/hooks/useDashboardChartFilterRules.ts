import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useViewerDashboardChartFilterValues } from '@/page-layout/dashboard-filters/hooks/useViewerDashboardChartFilterValues';
import { buildDashboardChartRecordFilters } from '@/page-layout/dashboard-filters/utils/buildDashboardChartRecordFilters';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';

export const useDashboardChartFilterRules = ({
  widgetId,
  fieldMetadataItems,
}: {
  widgetId: string;
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'type' | 'isActive'>[];
}) => {
  const viewerChartFilterValues = useViewerDashboardChartFilterValues(widgetId);
  const { userTimezone } = useUserTimezone();

  return buildDashboardChartRecordFilters({
    filterValues: viewerChartFilterValues,
    fieldMetadataItems,
    timeZone: userTimezone,
  });
};
