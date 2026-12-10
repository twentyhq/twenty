import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useDashboardChartTimezone } from '@/page-layout/dashboard-filters/hooks/useDashboardChartTimezone';
import { useIsDashboardFilteringEnabled } from '@/page-layout/dashboard-filters/hooks/useIsDashboardFilteringEnabled';
import { dashboardDraftChartFilterValuesComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftChartFilterValuesComponentFamilySelector';
import { buildDashboardChartRecordFilters } from '@/page-layout/dashboard-filters/utils/buildDashboardChartRecordFilters';
import { getDashboardChartConfiguration } from '@/page-layout/dashboard-filters/utils/getDashboardChartConfiguration';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';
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
  const isDashboardFilteringEnabled = useIsDashboardFilteringEnabled();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const timezone = useDashboardChartTimezone(configuration.timezone);
  const { userTimezone } = useUserTimezone();
  const draftChartFilterValues = useAtomComponentFamilySelectorValue(
    dashboardDraftChartFilterValuesComponentFamilySelector,
    widgetId,
  );

  return useMemo(
    () =>
      getDashboardChartConfiguration({
        configuration,
        timezone,
        dashboardRecordFilters:
          isDashboardFilteringEnabled && isPageLayoutInEditMode
            ? buildDashboardChartRecordFilters({
                filterValues: draftChartFilterValues,
                fieldMetadataItems,
                timeZone: userTimezone,
              })
            : [],
      }),
    [
      configuration,
      draftChartFilterValues,
      fieldMetadataItems,
      isDashboardFilteringEnabled,
      isPageLayoutInEditMode,
      timezone,
      userTimezone,
    ],
  );
};
