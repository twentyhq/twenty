import { type ApolloClient } from '@apollo/client';
import { useApolloClient } from '@apollo/client/react';
import { type MockedResponse } from '@apollo/client/testing';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router-dom';
import { expect, within } from 'storybook/test';

import { ApolloCoreClientContext } from '@/object-metadata/contexts/ApolloCoreClientContext';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { generateGroupByAggregateQuery } from '@/object-record/record-aggregate/utils/generateGroupByAggregateQuery';
import { PageLayoutRenderer } from '@/page-layout/components/PageLayoutRenderer';
import { isDashboardInEditModeComponentState } from '@/page-layout/states/isDashboardInEditModeComponentState';
import { LayoutRenderingProvider } from '@/ui/layout/contexts/LayoutRenderingContext';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  AggregateOperations,
  AxisNameDisplay,
  type BarChartConfiguration,
  BarChartLayout,
  FindOneFrontComponentDocument,
  FindOnePageLayoutDocument,
  GraphOrderBy,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  type PageLayoutWidget,
  WidgetConfigurationType,
  WidgetType,
} from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import {
  createTestWidget,
  TEST_STANDALONE_RICH_TEXT_CONFIGURATION,
} from '~/testing/mock-data/widget-configurations';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const mockPersonObjectMetadataItem = getMockObjectMetadataItemOrThrow('person');
const mockDashboardObjectMetadataItem =
  getMockObjectMetadataItemOrThrow('dashboard');

const idField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: mockPersonObjectMetadataItem,
  fieldName: 'id',
});
const nameField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: mockPersonObjectMetadataItem,
  fieldName: 'name',
});
const createdAtField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: mockPersonObjectMetadataItem,
  fieldName: 'createdAt',
});

const validatePageLayoutContent = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);

  await expect(await canvas.findByText('Revenue')).toBeVisible();
  await expect(await canvas.findByText('Revenue Sources')).toBeVisible();
  await expect(await canvas.findByText('Quarterly Comparison')).toBeVisible();
};

const mixedGraphsPageLayoutMocks = {
  __typename: 'PageLayout',
  id: 'mixed-graphs-layout',
  name: 'Mixed Graph Dashboard',
  type: PageLayoutType.DASHBOARD,
  objectMetadataId: mockDashboardObjectMetadataItem.id,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  deletedAt: null,
  tabs: [
    {
      __typename: 'PageLayoutTab',
      isActive: true,
      id: 'mixed-tab',
      title: 'Mixed Graphs',
      position: 0,
      pageLayoutId: 'mixed-graphs-layout',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      deletedAt: null,
      widgets: [
        {
          __typename: 'PageLayoutWidget',
          applicationId: '',
          universalIdentifier: 'universal-identifier-mock',
          isSystemSideEffect: false,
          isActive: true,
          id: 'number-widget',
          pageLayoutTabId: 'mixed-tab',
          type: WidgetType.GRAPH,
          title: 'Revenue',
          objectMetadataId: mockPersonObjectMetadataItem.id,
          position: {
            layoutMode: PageLayoutTabLayoutMode.GRID,
            __typename: 'PageLayoutWidgetGridPosition',
            row: 0,
            column: 0,
            rowSpan: 2,
            columnSpan: 3,
          },
          configuration: {
            __typename: 'AggregateChartConfiguration',
            configurationType: WidgetConfigurationType.AGGREGATE_CHART,
            aggregateOperation: AggregateOperations.COUNT,
            aggregateFieldMetadataId: idField.id,
          },
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          deletedAt: null,
        } satisfies PageLayoutWidget,
        {
          isSystemSideEffect: false,
          universalIdentifier: 'universal-identifier-mock',
          __typename: 'PageLayoutWidget',
          applicationId: '',
          isActive: true,
          id: 'pie-widget',
          pageLayoutTabId: 'mixed-tab',
          type: WidgetType.GRAPH,
          title: 'Revenue Sources',
          objectMetadataId: mockPersonObjectMetadataItem.id,
          position: {
            layoutMode: PageLayoutTabLayoutMode.GRID,
            __typename: 'PageLayoutWidgetGridPosition',
            row: 0,
            column: 6,
            rowSpan: 4,
            columnSpan: 3,
          },
          configuration: {
            __typename: 'PieChartConfiguration',
            configurationType: WidgetConfigurationType.PIE_CHART,
            aggregateOperation: AggregateOperations.COUNT,
            aggregateFieldMetadataId: idField.id,
            groupByFieldMetadataId: createdAtField.id,
            orderBy: GraphOrderBy.VALUE_DESC,
          },
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          deletedAt: null,
        } satisfies PageLayoutWidget,
        {
          isSystemSideEffect: false,
          universalIdentifier: 'universal-identifier-mock',
          __typename: 'PageLayoutWidget',
          applicationId: '',
          isActive: true,
          id: 'bar-widget',
          pageLayoutTabId: 'mixed-tab',
          type: WidgetType.GRAPH,
          title: 'Quarterly Comparison',
          objectMetadataId: mockPersonObjectMetadataItem.id,
          position: {
            layoutMode: PageLayoutTabLayoutMode.GRID,
            __typename: 'PageLayoutWidgetGridPosition',
            row: 2,
            column: 0,
            rowSpan: 4,
            columnSpan: 6,
          },
          configuration: {
            __typename: 'BarChartConfiguration',
            configurationType: WidgetConfigurationType.BAR_CHART,
            layout: BarChartLayout.VERTICAL,
            aggregateOperation: AggregateOperations.COUNT,
            aggregateFieldMetadataId: nameField.id,
            primaryAxisGroupByFieldMetadataId: createdAtField.id,
            primaryAxisOrderBy: GraphOrderBy.FIELD_ASC,
            axisNameDisplay: AxisNameDisplay.BOTH,
            displayDataLabel: false,
          } satisfies BarChartConfiguration,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          deletedAt: null,
        } as PageLayoutWidget,
      ],
    },
  ],
};

const FRONT_COMPONENT_ID = 'forecast-front-component';

const notesWidget = createTestWidget({
  id: 'notes-widget',
  title: 'Notes',
  type: WidgetType.STANDALONE_RICH_TEXT,
  objectMetadataId: null,
  configuration: TEST_STANDALONE_RICH_TEXT_CONFIGURATION,
});

const forecastWidget = createTestWidget({
  id: 'forecast-widget',
  title: 'Sales forecast',
  type: WidgetType.FRONT_COMPONENT,
  objectMetadataId: null,
  configuration: {
    __typename: 'FrontComponentConfiguration',
    configurationType: WidgetConfigurationType.FRONT_COMPONENT,
    frontComponentId: FRONT_COMPONENT_ID,
  },
});

const scrollingDashboard = {
  ...mixedGraphsPageLayoutMocks,
  id: 'scrolling-dashboard',
  tabs: mixedGraphsPageLayoutMocks.tabs.map((tab) => ({
    ...tab,
    id: 'scrolling-tab',
    pageLayoutId: 'scrolling-dashboard',
    widgets: [...tab.widgets, notesWidget, forecastWidget].map(
      (widget, index) => ({
        ...widget,
        id: `scrolling-${widget.id}`,
        pageLayoutTabId: 'scrolling-tab',
        position: {
          ...widget.position,
          column: 0,
          columnSpan: 12,
          row: index * 12,
          rowSpan: 12,
        },
      }),
    ),
  })),
};

const barChartGroupByQuery = generateGroupByAggregateQuery({
  objectMetadataItem: mockPersonObjectMetadataItem,
  aggregateOperationGqlFields: ['totalCount'],
});

const graphqlMocks: MockedResponse[] = [
  {
    request: {
      query: FindOneFrontComponentDocument,
      variables: { id: FRONT_COMPONENT_ID },
    },
    delay: Infinity,
  },
  ...[mixedGraphsPageLayoutMocks, scrollingDashboard].map((pageLayout) => ({
    request: {
      query: FindOnePageLayoutDocument,
      variables: { id: pageLayout.id },
    },
    result: { data: { getPageLayout: pageLayout } },
  })),
  {
    request: {
      query: barChartGroupByQuery,
      variables: {
        groupBy: [
          {
            createdAt: {
              granularity: 'DAY',
            },
          },
        ],
      },
    },
    result: {
      data: {
        peopleGroupBy: [
          {
            groupByDimensionValues: ['2024-01-15T00:00:00.000Z'],
            totalCount: 12,
          },
          {
            groupByDimensionValues: ['2024-02-15T00:00:00.000Z'],
            totalCount: 18,
          },
          {
            groupByDimensionValues: ['2024-03-15T00:00:00.000Z'],
            totalCount: 25,
          },
          {
            groupByDimensionValues: ['2024-04-15T00:00:00.000Z'],
            totalCount: 15,
          },
          {
            groupByDimensionValues: ['2024-05-15T00:00:00.000Z'],
            totalCount: 22,
          },
          {
            groupByDimensionValues: ['2024-06-15T00:00:00.000Z'],
            totalCount: 30,
          },
        ],
      },
    },
  },
];

const CoreClientProviderWrapper = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const apolloClient = useApolloClient() as ApolloClient;

  return (
    <ApolloCoreClientContext.Provider value={apolloClient}>
      {children}
    </ApolloCoreClientContext.Provider>
  );
};

const JestMetadataAndApolloMocksWrapper = getJestMetadataAndApolloMocksWrapper({
  apolloMocks: graphqlMocks,
});

const meta: Meta<typeof PageLayoutRenderer> = {
  title: 'Modules/PageLayout/PageLayoutRenderer',
  component: PageLayoutRenderer,
  decorators: [
    (Story, { args }) => (
      <MemoryRouter>
        <JestMetadataAndApolloMocksWrapper>
          <CoreClientProviderWrapper>
            <LayoutRenderingProvider
              value={{
                layoutType: PageLayoutType.DASHBOARD,
                targetRecordIdentifier: {
                  targetObjectNameSingular:
                    StandardObjectNameSingular.Dashboard,
                  id: args.pageLayoutId,
                },
              }}
            >
              <Story />
            </LayoutRenderingProvider>
          </CoreClientProviderWrapper>
        </JestMetadataAndApolloMocksWrapper>
      </MemoryRouter>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    pageLayoutId: mixedGraphsPageLayoutMocks.id,
  },
};

export default meta;

type Story = StoryObj<typeof meta>;

export const DesktopView: Story = {
  parameters: {
    viewport: {
      defaultViewport: 'desktop1',
    },
  },
  play: async ({ canvasElement }) => {
    await validatePageLayoutContent(canvasElement);
  },
};

export const MobileView: Story = {
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
  play: async ({ canvasElement }) => {
    await validatePageLayoutContent(canvasElement);
  },
};

const scrollingDashboardStory: Story = {
  args: { pageLayoutId: scrollingDashboard.id },
  render: (args) => (
    <div style={{ height: 320 }}>
      <PageLayoutRenderer {...args} />
    </div>
  ),
};

export const ScrollAndPrint: Story = {
  ...scrollingDashboardStory,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const firstChart = await canvas.findByText('Revenue');
    const scrollWrapper = firstChart.closest('.page-layout-scroll-wrapper');

    if (!scrollWrapper) {
      throw new Error('Dashboard scroll wrapper not found');
    }

    await expect(
      canvas.queryByText('Quarterly Comparison'),
    ).not.toBeInTheDocument();
    await expect(canvas.queryByText('Sales forecast')).not.toBeInTheDocument();
    await expect(
      canvas.queryByTestId('scrolling-notes-widget'),
    ).not.toBeInTheDocument();
    scrollWrapper.scrollTop = scrollWrapper.scrollHeight;
    await expect(await canvas.findByText('Sales forecast')).toBeVisible();
    await expect(canvas.getByText('Revenue')).toBe(firstChart);
    await expect(canvas.queryByText('Revenue Sources')).not.toBeInTheDocument();

    window.dispatchEvent(new Event('beforeprint'));
    await expect(
      canvas.getByTestId('scrolling-notes-widget'),
    ).toBeInTheDocument();
    await expect(canvas.getByText('Revenue Sources')).toBeInTheDocument();
    await expect(canvas.getByText('Quarterly Comparison')).toBeInTheDocument();
  },
};

export const EditOffscreenWidgets: Story = {
  ...scrollingDashboardStory,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText('Revenue');
    await expect(canvas.queryByText('Sales forecast')).not.toBeInTheDocument();
    await expect(
      canvas.queryByText('Quarterly Comparison'),
    ).not.toBeInTheDocument();

    const editMode = isDashboardInEditModeComponentState.atomFamily({
      instanceId: scrollingDashboard.id,
    });

    try {
      jotaiStore.set(editMode, true);
      await expect(
        await canvas.findByText('Quarterly Comparison'),
      ).toBeInTheDocument();
      await expect(
        await canvas.findByText('Sales forecast'),
      ).toBeInTheDocument();
    } finally {
      jotaiStore.set(editMode, false);
    }
  },
};
