import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { DashboardDateFiltersBar } from '@/page-layout/dashboard-filters/components/DashboardDateFiltersBar';
import { dashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/dashboardFilterOverridesFamilyState';
import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { getDashboardFilterOverridesKey } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesKey';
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
import { GraphWidgetBarChartRenderer } from '@/page-layout/widgets/graph/graph-widget-bar-chart/components/GraphWidgetBarChartRenderer';
import { WidgetComponentInstanceContext } from '@/page-layout/widgets/states/contexts/WidgetComponentInstanceContext';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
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
} from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { mockedWorkspaceMemberRecords } from '~/testing/mock-data/generated/data/workspaceMembers/mock-workspaceMembers-data';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { mockedApolloClient } from '~/testing/mockedApolloClient';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const PAGE_LAYOUT_ID = 'dashboard-date-filters-bar-story';
const OVERVIEW_TAB_ID = 'overview';
const TEAM_TAB_ID = 'team';
const PIPELINE_CHART_ID = 'pipeline-chart';
const TEAM_CHART_ID = 'team-chart';
const REPORTING_PERIOD_FILTER_ID = 'reporting-period';

const opportunity = getMockObjectMetadataItemOrThrow('opportunity');
const getOpportunityFieldId = (fieldName: string) =>
  getMockFieldMetadataItemOrThrow({
    objectMetadataItem: opportunity,
    fieldName,
  }).id;
const closeDateFieldId = getOpportunityFieldId('closeDate');

const makeChart = (id: string, tabId: string) => ({
  ...makeWidget(id, 0, tabId),
  type: WidgetType.GRAPH,
  objectMetadataId: opportunity.id,
  configuration: buildDefaultBarChartConfiguration({
    fieldSelection: {
      groupByFieldMetadataIdX: getOpportunityFieldId('stage'),
      aggregateFieldMetadataId: getOpportunityFieldId('amount'),
    },
  }),
});

const makeDateFilter = ({
  id,
  label,
  position,
  widgetId,
}: {
  id: string;
  label: string;
  position: number;
  widgetId: string;
}): NonNullable<PageLayout['filters']>[number] => ({
  __typename: 'PageLayoutFilter',
  id,
  type: PageLayoutFilterType.DATE,
  label,
  icon: null,
  position,
  defaultValue: {
    __typename: 'PageLayoutFilterDefaultValue',
    operand: ViewFilterOperand.IS_IN_PAST,
    value: '',
  },
  bindings: [
    {
      __typename: 'PageLayoutFilterBinding',
      id: `${id}-${widgetId}`,
      pageLayoutWidgetId: widgetId,
      fieldMetadataId: closeDateFieldId,
    },
  ],
});

const pageLayout: PageLayout = {
  ...makeDraft([
    makeTab(OVERVIEW_TAB_ID, [makeChart(PIPELINE_CHART_ID, OVERVIEW_TAB_ID)]),
    makeTab(TEAM_TAB_ID, [makeChart(TEAM_CHART_ID, TEAM_TAB_ID)], 1),
  ]),
  id: PAGE_LAYOUT_ID,
  type: PageLayoutType.DASHBOARD,
  applicationId: '',
  universalIdentifier: PAGE_LAYOUT_ID,
  isSystemSideEffect: false,
  createdAt: MOCKED_DATE,
  updatedAt: MOCKED_DATE,
  deletedAt: null,
  filters: [
    makeDateFilter({
      id: REPORTING_PERIOD_FILTER_ID,
      label: 'Reporting period',
      position: 0,
      widgetId: PIPELINE_CHART_ID,
    }),
    makeDateFilter({
      id: 'team-period',
      label: 'Team period',
      position: 1,
      widgetId: TEAM_CHART_ID,
    }),
  ],
};

const chartDataRequest = fn();

const initializeStory = ({
  isInEditMode = false,
  overrides = {},
}: {
  isInEditMode?: boolean;
  overrides?: DashboardFilterOverrides;
} = {}) => {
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
  jotaiStore.set(
    pageLayoutDraftComponentState.atomFamily({ instanceId: PAGE_LAYOUT_ID }),
    pageLayout,
  );
  jotaiStore.set(
    isDashboardInEditModeComponentState.atomFamily({
      instanceId: PAGE_LAYOUT_ID,
    }),
    isInEditMode,
  );
  jotaiStore.set(
    dashboardFilterOverridesFamilyState.atomFamily(
      getDashboardFilterOverridesKey({
        workspaceMemberId: mockedWorkspaceMemberRecords[0].id,
        pageLayoutId: PAGE_LAYOUT_ID,
      }),
    ),
    overrides,
  );
};

const expectChartRequestedWith = (
  pageFilterValue: Pick<
    NonNullable<
      BarChartDataQueryVariables['input']['pageFilterValues']
    >[number],
    'operand' | 'value'
  >,
) =>
  waitFor(() =>
    expect(chartDataRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({
        widgetId: PIPELINE_CHART_ID,
        pageFilterValues: [
          {
            pageLayoutFilterId: REPORTING_PERIOD_FILTER_ID,
            ...pageFilterValue,
          },
        ],
      }),
    ),
  );

const meta: Meta<typeof DashboardDateFiltersBar> = {
  title: 'Modules/PageLayout/DashboardFilters/DashboardDateFiltersBar',
  component: DashboardDateFiltersBar,
  decorators: [
    (Story) => (
      <PageLayoutTestWrapper
        instanceId={PAGE_LAYOUT_ID}
        layoutType={PageLayoutType.DASHBOARD}
        store={jotaiStore}
      >
        <Story />
        <WidgetComponentInstanceContext.Provider
          value={{ instanceId: PIPELINE_CHART_ID }}
        >
          <div style={{ height: '300px' }}>
            <GraphWidgetBarChartRenderer />
          </div>
        </WidgetComponentInstanceContext.Provider>
      </PageLayoutTestWrapper>
    ),
    ComponentDecorator,
    MemoryRouterDecorator,
    ObjectMetadataItemsDecorator,
  ],
  parameters: {
    container: { width: 700, height: 500 },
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
  args: { activeTabId: OVERVIEW_TAB_ID },
  beforeEach: async () => {
    chartDataRequest.mockClear();
    await mockedApolloClient.clearStore();
    initializeStory();
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const SavedDefault: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('Reporting period');
    await canvas.findByText(': Past');
    expect(canvas.queryByText('Team period')).toBeNull();
    expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();
    await expectChartRequestedWith({
      operand: ViewFilterOperand.IS_IN_PAST,
      value: '',
    });
  },
};

export const PickAnotherValueThenReset: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByText('Reporting period'));
    await userEvent.click(await page.findByText('Is in past'));
    await userEvent.click(await page.findByText('Is in future'));
    await userEvent.keyboard('{Escape}');

    await canvas.findByText(': Future');
    await expectChartRequestedWith({
      operand: ViewFilterOperand.IS_IN_FUTURE,
      value: '',
    });

    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));

    await canvas.findByText(': Past');
    expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();
  },
};

export const ValuePickedByViewer: Story = {
  beforeEach: () => {
    initializeStory({
      overrides: {
        [REPORTING_PERIOD_FILTER_ID]: {
          operand: ViewFilterOperand.IS,
          value: '2026-12-04',
        },
      },
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByRole('button', { name: 'Reset' });
    await expectChartRequestedWith({
      operand: ViewFilterOperand.IS,
      value: '2026-12-04',
    });
  },
};

export const EditModePreviewsTheDefault: Story = {
  beforeEach: () => {
    initializeStory({ isInEditMode: true });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText(': Past');
    expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();
    await waitFor(() =>
      expect(chartDataRequest).toHaveBeenLastCalledWith(
        expect.objectContaining({
          configuration: expect.objectContaining({
            filter: {
              recordFilters: [
                {
                  fieldMetadataId: closeDateFieldId,
                  operand: ViewFilterOperand.IS_IN_PAST,
                  value: '',
                },
              ],
            },
          }),
        }),
      ),
    );
    expect(chartDataRequest).not.toHaveBeenCalledWith(
      expect.objectContaining({ pageFilterValues: expect.anything() }),
    );
  },
};
