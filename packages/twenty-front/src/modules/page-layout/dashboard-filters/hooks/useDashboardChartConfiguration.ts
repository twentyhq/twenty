import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useDashboardChartRecordFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardChartRecordFilters';
import { useDashboardChartTimezone } from '@/page-layout/dashboard-filters/hooks/useDashboardChartTimezone';
import { getDashboardChartConfiguration } from '@/page-layout/dashboard-filters/utils/getDashboardChartConfiguration';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useMemo } from 'react';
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
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'isActive' | 'type'>[];
  configuration: TChartConfiguration;
}): TChartConfiguration => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const timezone = useDashboardChartTimezone(configuration.timezone);
  const dashboardRecordFilters = useDashboardChartRecordFilters({
    widgetId,
    fieldMetadataItems,
  });

  return useMemo(
    () =>
      getDashboardChartConfiguration({
        configuration,
        timezone,
        dashboardRecordFilters: isPageLayoutInEditMode
          ? dashboardRecordFilters
          : [],
      }),
    [configuration, dashboardRecordFilters, isPageLayoutInEditMode, timezone],
  );
};
