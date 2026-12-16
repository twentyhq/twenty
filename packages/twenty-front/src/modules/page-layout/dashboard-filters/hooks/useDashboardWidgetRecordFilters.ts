import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useDashboardWidgetFilterValues } from '@/page-layout/dashboard-filters/hooks/useDashboardWidgetFilterValues';
import { buildDashboardWidgetRecordFilters } from '@/page-layout/dashboard-filters/utils/buildDashboardWidgetRecordFilters';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';

export const useDashboardWidgetRecordFilters = ({
  widgetId,
  fieldMetadataItems,
}: {
  widgetId: string;
  fieldMetadataItems: Pick<
    FieldMetadataItem,
    'id' | 'type' | 'isActive' | 'options'
  >[];
}) => {
  const widgetFilterValues = useDashboardWidgetFilterValues(widgetId);
  const { userTimezone } = useUserTimezone();

  return buildDashboardWidgetRecordFilters({
    filterValues: widgetFilterValues,
    fieldMetadataItems,
    timeZone: userTimezone,
  });
};
