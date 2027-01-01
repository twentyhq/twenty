import { useDashboardChartFirstDayOfTheWeek } from '@/page-layout/dashboard-filters/hooks/useDashboardChartFirstDayOfTheWeek';
import { useDashboardWidgetRecordFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardWidgetRecordFilters';
import { useDashboardChartTimezone } from '@/page-layout/dashboard-filters/hooks/useDashboardChartTimezone';
import { getDashboardChartConfiguration } from '@/page-layout/dashboard-filters/utils/getDashboardChartConfiguration';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { type ChartFilter } from 'twenty-shared/types';

export const useDashboardChartConfiguration = <
  TChartConfiguration extends {
    filter?: ChartFilter | null;
    timezone?: string | null;
    firstDayOfTheWeek?: number | null;
  },
>({
  widgetId,
  objectMetadataId,
  configuration,
}: {
  widgetId: string;
  objectMetadataId: string;
  configuration: TChartConfiguration;
}): TChartConfiguration => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const timezone = useDashboardChartTimezone(configuration.timezone);
  const firstDayOfTheWeek = useDashboardChartFirstDayOfTheWeek(
    configuration.firstDayOfTheWeek,
  );
  const dashboardRecordFilters = useDashboardWidgetRecordFilters({
    widgetId,
    objectMetadataId,
  });

  return getDashboardChartConfiguration({
    configuration,
    timezone,
    firstDayOfTheWeek,
    dashboardRecordFilters: isPageLayoutInEditMode
      ? dashboardRecordFilters
      : [],
  });
};
