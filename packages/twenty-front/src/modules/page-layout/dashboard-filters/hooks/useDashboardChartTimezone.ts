import { useIsDashboardFilteringEnabled } from '@/page-layout/dashboard-filters/hooks/useIsDashboardFilteringEnabled';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';

export const useDashboardChartTimezone = (savedTimezone?: string | null) => {
  const isDashboardFilteringEnabled = useIsDashboardFilteringEnabled();
  const { userTimezone } = useUserTimezone();

  return isDashboardFilteringEnabled ? userTimezone : savedTimezone;
};
