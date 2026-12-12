import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { PageLayoutTestWrapper } from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { isDashboardInEditModeComponentState } from '@/page-layout/states/isDashboardInEditModeComponentState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import {
  makeDraft,
  makeTab,
  makeWidget,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { type PageLayout } from '@/page-layout/types/PageLayout';
import { buildDefaultBarChartConfiguration } from '@/page-layout/utils/buildDefaultBarChartConfiguration';
import { toDraftPageLayout } from '@/page-layout/utils/toDraftPageLayout';
import { GraphWidgetBarChartRenderer } from '@/page-layout/widgets/graph/graph-widget-bar-chart/components/GraphWidgetBarChartRenderer';
import { WidgetComponentInstanceContext } from '@/page-layout/widgets/states/contexts/WidgetComponentInstanceContext';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, fn, waitFor } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import {
  type BarChartDataQuery,
  type BarChartDataQueryVariables,
  BarChartGroupMode,
  BarChartLayout,
  FeatureFlagKey,
  PageLayoutFilterType,
  PageLayoutType,
  ViewFilterOperand,
  WidgetType,
  PageLayoutWidth,
} from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { mockedApolloClient } from '~/testing/mockedApolloClient';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const PAGE_LAYOUT_ID = 'bar-chart-renderer-story';
const TAB_ID = 'overview';
const CHART_ID = 'pipeline-chart';
const REPORTING_PERIOD_FILTER_ID = 'reporting-period';

const opportunity = getMockObjectMetadataItemOrThrow('opportunity');
const getOpportunityFieldId = (fieldName: string) =>
  getMockFieldMetadataItemOrThrow({
    objectMetadataItem: opportunity,
    fieldName,
  }).id;
const closeDateFieldId = getOpportunityFieldId('closeDate');

const pageLayout: PageLayout = {
  ...makeDraft([
    makeTab(TAB_ID, [
      {
        ...makeWidget(CHART_ID, 0, TAB_ID),
        type: WidgetType.GRAPH,
        objectMetadataId: opportunity.id,
        configuration: buildDefaultBarChartConfiguration({
          fieldSelection: {
            groupByFieldMetadataIdX: getOpportunityFieldId('stage'),
            aggregateFieldMetadataId: getOpportunityFieldId('amount'),
          },
        }),
      },
    ]),
  ]),
  id: PAGE_LAYOUT_ID,
  type: PageLayoutType.DASHBOARD,
  applicationId: '',
  width: PageLayoutWidth.WIDE,
  universalIdentifier: PAGE_LAYOUT_ID,
  isSystemSideEffect: false,
  createdAt: MOCKED_DATE,
  updatedAt: MOCKED_DATE,
  deletedAt: null,
  filters: [
    {
      id: REPORTING_PERIOD_FILTER_ID,
      type: PageLayoutFilterType.DATE,
      label: 'Reporting period',
      position: 0,
      defaultValue: { operand: ViewFilterOperand.IS_IN_PAST, value: '' },
      bindings: [
        {
          id: `${REPORTING_PERIOD_FILTER_ID}-${CHART_ID}`,
          pageLayoutWidgetId: CHART_ID,
          fieldMetadataId: closeDateFieldId,
        },
      ],
    },
  ],
};

const chartDataRequest = fn();

const setIsInEditMode = (isInEditMode: boolean) =>
  jotaiStore.set(
    isDashboardInEditModeComponentState.atomFamily({
      instanceId: PAGE_LAYOUT_ID,
    }),
    isInEditMode,
  );

const meta: Meta<typeof GraphWidgetBarChartRenderer> = {
  title: 'Modules/PageLayout/Widgets/GraphWidgetBarChartRenderer',
  component: GraphWidgetBarChartRenderer,
  decorators: [
    (Story) => (
      <PageLayoutTestWrapper
        instanceId={PAGE_LAYOUT_ID}
        layoutType={PageLayoutType.DASHBOARD}
        store={jotaiStore}
      >
        <WidgetComponentInstanceContext.Provider
          value={{ instanceId: CHART_ID }}
        >
          <div style={{ height: '300px' }}>
            <Story />
          </div>
        </WidgetComponentInstanceContext.Provider>
      </PageLayoutTestWrapper>
    ),
    ComponentDecorator,
    MemoryRouterDecorator,
    ObjectMetadataItemsDecorator,
  ],
  parameters: {
    container: { width: 700, height: 400 },
    msw: {
      handlers: [
        graphql.query<BarChartDataQuery, BarChartDataQueryVariables>(
          'BarChartData',
          ({ variables }) => {
            chartDataRequest(variables.input);

            return HttpResponse.json({
              data: {
                barChartData: {
                  __typename: 'BarChartData',
                  data: [{ stage: 'New', amount: 3 }],
                  indexBy: 'stage',
                  keys: ['amount'],
                  series: [
                    {
                      __typename: 'BarChartSeries',
                      key: 'amount',
                      label: 'Amount',
                    },
                  ],
                  xAxisLabel: 'Stage',
                  yAxisLabel: 'Amount',
                  showLegend: false,
                  showDataLabels: false,
                  layout: BarChartLayout.VERTICAL,
                  groupMode: BarChartGroupMode.STACKED,
                  hasTooManyGroups: false,
                  formattedToRawLookup: {},
                },
              },
            });
          },
        ),
      ],
    },
  },
  beforeEach: async () => {
    chartDataRequest.mockClear();
    await mockedApolloClient.clearStore();
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [
        ...mockCurrentWorkspace.featureFlags,
        { key: FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED, value: true },
      ],
    });
    jotaiStore.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      pageLayout,
    );
    const draftPageLayout = toDraftPageLayout(pageLayout);

    jotaiStore.set(
      pageLayoutDraftComponentState.atomFamily({ instanceId: PAGE_LAYOUT_ID }),
      {
        ...draftPageLayout,
        filters: draftPageLayout.filters?.map((filter) => ({
          ...filter,
          defaultValue: { operand: ViewFilterOperand.IS_TODAY, value: '' },
        })),
      },
    );
    setIsInEditMode(false);
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const SendsTheSavedDashboardFilterValue: Story = {
  play: async () => {
    await waitFor(() =>
      expect(chartDataRequest).toHaveBeenLastCalledWith(
        expect.objectContaining({
          widgetId: CHART_ID,
          pageFilterValues: [
            {
              pageLayoutFilterId: REPORTING_PERIOD_FILTER_ID,
              operand: ViewFilterOperand.IS_IN_PAST,
              value: '',
            },
          ],
        }),
      ),
    );
    expect(chartDataRequest).toHaveBeenCalledTimes(1);
    expect(
      chartDataRequest.mock.lastCall?.[0].configuration,
    ).not.toHaveProperty('filter');
  },
};

export const PreviewsTheDraftDashboardFilterValueInEditMode: Story = {
  beforeEach: () => setIsInEditMode(true),
  play: async () => {
    await waitFor(() =>
      expect(chartDataRequest).toHaveBeenLastCalledWith(
        expect.objectContaining({
          configuration: expect.objectContaining({
            filter: {
              recordFilters: [
                {
                  fieldMetadataId: closeDateFieldId,
                  operand: ViewFilterOperand.IS_TODAY,
                  value: '',
                },
              ],
            },
          }),
        }),
      ),
    );
    expect(chartDataRequest).toHaveBeenCalledTimes(1);
    expect(chartDataRequest.mock.lastCall?.[0]).not.toHaveProperty(
      'pageFilterValues',
    );
  },
};
