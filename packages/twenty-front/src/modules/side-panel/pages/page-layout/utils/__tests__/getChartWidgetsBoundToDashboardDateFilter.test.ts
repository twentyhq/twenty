import { buildDefaultBarChartConfiguration } from '@/page-layout/utils/buildDefaultBarChartConfiguration';
import { GraphType } from '@/side-panel/pages/page-layout/types/GraphType';
import { getChartWidgetsBoundToDashboardDateFilter } from '@/side-panel/pages/page-layout/utils/getChartWidgetsBoundToDashboardDateFilter';
import { WidgetConfigurationType } from '~/generated-metadata/graphql';

const makeChart = ({
  id,
  title,
  isActive = true,
}: {
  id: string;
  title: string;
  isActive?: boolean;
}) => ({
  id,
  title,
  isActive,
  configuration: buildDefaultBarChartConfiguration({}),
});

const makeBinding = (pageLayoutWidgetId: string) => ({
  pageLayoutWidgetId,
  fieldMetadataId: 'close-date',
});

describe('getChartWidgetsBoundToDashboardDateFilter', () => {
  it('should list the active charts the filter is connected to, across tabs', () => {
    expect(
      getChartWidgetsBoundToDashboardDateFilter({
        dateFilter: {
          bindings: [makeBinding('pipeline-chart'), makeBinding('team-chart')],
        },
        tabs: [
          {
            isActive: true,
            widgets: [
              makeChart({ id: 'pipeline-chart', title: 'Pipeline' }),
              makeChart({ id: 'unconnected-chart', title: 'Revenue' }),
            ],
          },
          {
            isActive: true,
            widgets: [makeChart({ id: 'team-chart', title: 'Team' })],
          },
        ],
      }),
    ).toEqual([
      {
        id: 'pipeline-chart',
        title: 'Pipeline',
        graphType: GraphType.VERTICAL_BAR,
      },
      { id: 'team-chart', title: 'Team', graphType: GraphType.VERTICAL_BAR },
    ]);
  });

  it('should skip removed charts, removed tabs and widgets that are not charts', () => {
    expect(
      getChartWidgetsBoundToDashboardDateFilter({
        dateFilter: {
          bindings: [
            makeBinding('removed-chart'),
            makeBinding('chart-on-removed-tab'),
            makeBinding('rich-text'),
          ],
        },
        tabs: [
          {
            isActive: true,
            widgets: [
              makeChart({
                id: 'removed-chart',
                title: 'Pipeline',
                isActive: false,
              }),
              {
                id: 'rich-text',
                title: 'Notes',
                isActive: true,
                configuration: {
                  __typename: 'StandaloneRichTextConfiguration',
                  configurationType:
                    WidgetConfigurationType.STANDALONE_RICH_TEXT,
                  body: {},
                },
              },
            ],
          },
          {
            isActive: false,
            widgets: [makeChart({ id: 'chart-on-removed-tab', title: 'Team' })],
          },
        ],
      }),
    ).toEqual([]);
  });
});
