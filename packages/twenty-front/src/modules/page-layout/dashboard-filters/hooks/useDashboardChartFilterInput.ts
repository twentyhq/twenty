import { DashboardFilterValuesContext } from '@/page-layout/dashboard-filters/contexts/DashboardFilterValuesContext';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useContext } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

export const useDashboardChartFilterInput = (widgetId?: string) => {
  const filterValuesByWidgetId = useContext(DashboardFilterValuesContext);
  const { userTimezone } = useUserTimezone();

  if (!isDefined(widgetId)) {
    return;
  }

  const pageFilterValues = filterValuesByWidgetId?.get(widgetId);

  return isNonEmptyArray(pageFilterValues)
    ? {
        input: { widgetId, pageFilterValues },
        configuration: { timezone: userTimezone },
      }
    : undefined;
};
