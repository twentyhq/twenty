import { DashboardFilterValuesContext } from '@/page-layout/dashboard-filters/contexts/DashboardFilterValuesContext';
import { useContext } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

export const useDashboardChartFilterInput = (widgetId?: string) => {
  const filterValuesByWidgetId = useContext(DashboardFilterValuesContext);

  if (!isDefined(widgetId)) {
    return;
  }

  const pageFilterValues = filterValuesByWidgetId
    ?.get(widgetId)
    ?.map(({ pageLayoutFilterId, operand, value }) => ({
      pageLayoutFilterId,
      operand,
      value,
    }));

  return isNonEmptyArray(pageFilterValues)
    ? { input: { widgetId, pageFilterValues } }
    : undefined;
};
