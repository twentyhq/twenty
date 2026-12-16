import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { GRAPH_TYPE_INFORMATION } from '@/side-panel/pages/page-layout/constants/GraphTypeInformation';
import { type PageLayoutSidePanelPage } from '@/side-panel/pages/page-layout/types/PageLayoutSidePanelPage';
import { getCurrentGraphTypeFromConfig } from '@/side-panel/pages/page-layout/utils/getCurrentGraphTypeFromConfig';
import { getPageLayoutIcon } from '@/side-panel/pages/page-layout/utils/getPageLayoutIcon';
import { isWidgetConfigurationOfType } from '@/side-panel/pages/page-layout/utils/isWidgetConfigurationOfType';
import { isWidgetConfigurationOfTypeGraph } from '@/side-panel/pages/page-layout/utils/isWidgetConfigurationOfTypeGraph';
import { SidePanelPages } from 'twenty-shared/types';
import { type IconComponent } from 'twenty-ui/icon';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export type DashboardFilterBoundWidget = Pick<
  PageLayoutWidget,
  'id' | 'title'
> & {
  tabId: string;
  Icon: IconComponent;
  sidePanelPage: PageLayoutSidePanelPage;
};

export const getWidgetsBoundToDashboardFilter = ({
  filter,
  tabs,
}: {
  filter: Pick<PageLayoutFilter, 'bindings'>;
  tabs: (Pick<PageLayoutTab, 'id' | 'isActive'> & {
    widgets: Pick<
      PageLayoutWidget,
      'id' | 'title' | 'isActive' | 'configuration'
    >[];
  })[];
}) => {
  const boundWidgetIds = new Set(
    filter.bindings.map(({ pageLayoutWidgetId }) => pageLayoutWidgetId),
  );

  return tabs
    .filter(({ isActive }) => isActive)
    .flatMap(({ id: tabId, widgets }) =>
      widgets.flatMap(
        ({
          id,
          title,
          isActive,
          configuration,
        }): DashboardFilterBoundWidget[] => {
          if (!isActive || !boundWidgetIds.has(id)) {
            return [];
          }

          if (isWidgetConfigurationOfTypeGraph(configuration)) {
            return [
              {
                id,
                title,
                tabId,
                Icon: GRAPH_TYPE_INFORMATION[
                  getCurrentGraphTypeFromConfig(configuration)
                ].icon,
                sidePanelPage: SidePanelPages.DashboardChartSettings,
              },
            ];
          }

          if (
            isWidgetConfigurationOfType(
              configuration,
              'RecordTableConfiguration',
            )
          ) {
            return [
              {
                id,
                title,
                tabId,
                Icon: getPageLayoutIcon(
                  SidePanelPages.DashboardRecordTableSettings,
                ),
                sidePanelPage: SidePanelPages.DashboardRecordTableSettings,
              },
            ];
          }

          return [];
        },
      ),
    );
};
