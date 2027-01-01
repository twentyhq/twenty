import { useIsDashboardFilteringEnabled } from '@/page-layout/dashboard-filters/hooks/useIsDashboardFilteringEnabled';
import { useUserFirstDayOfTheWeek } from '@/ui/input/components/internal/date/hooks/useUserFirstDayOfTheWeek';
import { convertFirstDayOfTheWeekToCalendarStartDayNumber } from 'twenty-shared/utils';

export const useDashboardChartFirstDayOfTheWeek = (
  savedFirstDayOfTheWeek?: number | null,
) => {
  const isDashboardFilteringEnabled = useIsDashboardFilteringEnabled();
  const { userFirstDayOfTheWeek } = useUserFirstDayOfTheWeek();

  return isDashboardFilteringEnabled
    ? convertFirstDayOfTheWeekToCalendarStartDayNumber(userFirstDayOfTheWeek)
    : savedFirstDayOfTheWeek;
};
