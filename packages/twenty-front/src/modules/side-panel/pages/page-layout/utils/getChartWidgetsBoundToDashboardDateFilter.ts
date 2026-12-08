import { type DashboardDateFilter } from '@/page-layout/dashboard-filters/types/DashboardDateFilter';
import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { getCurrentGraphTypeFromConfig } from '@/side-panel/pages/page-layout/utils/getCurrentGraphTypeFromConfig';
import { isWidgetConfigurationOfTypeGraph } from '@/side-panel/pages/page-layout/utils/isWidgetConfigurationOfTypeGraph';

export const getChartWidgetsBoundToDashboardDateFilter = ({
  dateFilter,
  tabs,
}: {
  dateFilter: Pick<DashboardDateFilter, 'bindings'>;
  tabs: (Pick<PageLayoutTab, 'isActive'> & {
    widgets: Pick<
      PageLayoutWidget,
      'id' | 'title' | 'isActive' | 'configuration'
    >[];
  })[];
}) => {
  const boundWidgetIds = new Set(
    dateFilter.bindings.map(({ pageLayoutWidgetId }) => pageLayoutWidgetId),
  );

  return tabs
    .filter(({ isActive }) => isActive)
    .flatMap(({ widgets }) => widgets)
    .flatMap(({ id, title, isActive, configuration }) => {
      if (
        !isActive ||
        !boundWidgetIds.has(id) ||
        !isWidgetConfigurationOfTypeGraph(configuration)
      ) {
        return [];
      }

      return [
        { id, title, graphType: getCurrentGraphTypeFromConfig(configuration) },
      ];
    });
};
