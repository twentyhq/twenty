import { fieldMetadataItemByIdMapSelector } from '@/object-metadata/states/fieldMetadataItemByIdMapSelector';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useDashboardWidgetFilterValues } from '@/page-layout/dashboard-filters/hooks/useDashboardWidgetFilterValues';
import { buildDashboardWidgetRecordFilters } from '@/page-layout/dashboard-filters/utils/buildDashboardWidgetRecordFilters';
import { useUserFirstDayOfTheWeek } from '@/ui/input/components/internal/date/hooks/useUserFirstDayOfTheWeek';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useDashboardWidgetRecordFilters = ({
  widgetId,
  fieldMetadataItems,
}: {
  widgetId: string;
  fieldMetadataItems: Pick<FieldMetadataItem, 'id'>[];
}) => {
  const widgetFilterValues = useDashboardWidgetFilterValues(widgetId);
  const fieldMetadataItemByIdMap = useAtomStateValue(
    fieldMetadataItemByIdMapSelector,
  );
  const { userTimezone } = useUserTimezone();
  const { userFirstDayOfTheWeek } = useUserFirstDayOfTheWeek();

  return buildDashboardWidgetRecordFilters({
    filterValues: widgetFilterValues,
    fieldMetadataItems,
    fieldMetadataItemByIdMap,
    timeZone: userTimezone,
    firstDayOfTheWeek: userFirstDayOfTheWeek,
  });
};
