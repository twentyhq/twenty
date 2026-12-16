import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { useDashboardWidgetFilterValues } from '@/page-layout/dashboard-filters/hooks/useDashboardWidgetFilterValues';
import { buildDashboardWidgetRecordFilters } from '@/page-layout/dashboard-filters/utils/buildDashboardWidgetRecordFilters';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useDashboardWidgetRecordFilters = (widgetId: string) => {
  const widgetFilterValues = useDashboardWidgetFilterValues(widgetId);
  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );
  const { userTimezone } = useUserTimezone();

  return buildDashboardWidgetRecordFilters({
    filterValues: widgetFilterValues,
    fieldMetadataItems: flattenedFieldMetadataItems,
    timeZone: userTimezone,
  });
};
