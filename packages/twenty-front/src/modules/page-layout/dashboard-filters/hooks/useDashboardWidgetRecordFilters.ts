import { fieldMetadataItemByIdMapSelector } from '@/object-metadata/states/fieldMetadataItemByIdMapSelector';
import { useDashboardWidgetFilterValues } from '@/page-layout/dashboard-filters/hooks/useDashboardWidgetFilterValues';
import { buildDashboardWidgetRecordFilters } from '@/page-layout/dashboard-filters/utils/buildDashboardWidgetRecordFilters';
import { useUserFirstDayOfTheWeek } from '@/ui/input/components/internal/date/hooks/useUserFirstDayOfTheWeek';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useDashboardWidgetRecordFilters = ({
  widgetId,
  objectMetadataId,
}: {
  widgetId: string;
  objectMetadataId: string;
}) => {
  const widgetFilterValues = useDashboardWidgetFilterValues(widgetId);
  const fieldMetadataItemByIdMap = useAtomStateValue(
    fieldMetadataItemByIdMapSelector,
  );
  const { userTimezone } = useUserTimezone();
  const { userFirstDayOfTheWeek } = useUserFirstDayOfTheWeek();

  return buildDashboardWidgetRecordFilters({
    filterValues: widgetFilterValues,
    objectMetadataId,
    fieldMetadataItemByIdMap,
    timeZone: userTimezone,
    firstDayOfTheWeek: userFirstDayOfTheWeek,
  });
};
