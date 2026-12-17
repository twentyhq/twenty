import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useDashboardWidgetRecordFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardWidgetRecordFilters';
import { useDashboardChartTimezone } from '@/page-layout/dashboard-filters/hooks/useDashboardChartTimezone';
import { getDashboardChartConfiguration } from '@/page-layout/dashboard-filters/utils/getDashboardChartConfiguration';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { type ChartFilter } from 'twenty-shared/types';

export const useDashboardChartConfiguration = <
  TChartConfiguration extends {
    filter?: ChartFilter | null;
    timezone?: string | null;
  },
>({
  widgetId,
  fieldMetadataItems,
  configuration,
}: {
  widgetId: string;
  fieldMetadataItems: Pick<
    FieldMetadataItem,
    'id' | 'isActive' | 'type' | 'options'
  >[];
  configuration: TChartConfiguration;
}): TChartConfiguration => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const timezone = useDashboardChartTimezone(configuration.timezone);
  const dashboardRecordFilters = useDashboardWidgetRecordFilters({
    widgetId,
    fieldMetadataItems,
  });

  return getDashboardChartConfiguration({
    configuration,
    timezone,
    dashboardRecordFilters: isPageLayoutInEditMode
      ? dashboardRecordFilters
      : [],
  });
};
