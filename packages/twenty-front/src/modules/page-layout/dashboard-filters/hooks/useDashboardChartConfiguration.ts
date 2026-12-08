import { useIsDashboardFilteringEnabled } from '@/page-layout/dashboard-filters/hooks/useIsDashboardFilteringEnabled';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useMemo } from 'react';

export const useDashboardChartConfiguration = <
  TChartConfiguration extends { timezone?: string | null },
>({
  configuration,
}: {
  configuration: TChartConfiguration;
}): TChartConfiguration => {
  const isDashboardFilteringEnabled = useIsDashboardFilteringEnabled();
  const { userTimezone } = useUserTimezone();

  return useMemo(
    () =>
      isDashboardFilteringEnabled
        ? { ...configuration, timezone: userTimezone }
        : configuration,
    [configuration, isDashboardFilteringEnabled, userTimezone],
  );
};
