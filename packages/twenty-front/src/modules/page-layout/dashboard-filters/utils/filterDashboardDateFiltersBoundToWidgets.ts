import { type DashboardDateFilter } from '@/page-layout/dashboard-filters/types/DashboardDateFilter';
import { isDashboardDateFilterChart } from '@/page-layout/dashboard-filters/utils/isDashboardDateFilterChart';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';

export const filterDashboardDateFiltersBoundToWidgets = ({
  dateFilters,
  widgets,
}: {
  dateFilters: DashboardDateFilter[];
  widgets: Pick<PageLayoutWidget, 'id' | 'configuration'>[];
}) => {
  const chartWidgetIds = new Set(
    widgets
      .filter(({ configuration }) =>
        isDashboardDateFilterChart(configuration.configurationType),
      )
      .map(({ id }) => id),
  );

  return dateFilters.filter(({ bindings }) =>
    bindings.some(({ pageLayoutWidgetId }) =>
      chartWidgetIds.has(pageLayoutWidgetId),
    ),
  );
};
