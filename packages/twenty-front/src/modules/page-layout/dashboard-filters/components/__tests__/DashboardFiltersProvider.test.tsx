import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { DashboardFiltersProvider } from '@/page-layout/dashboard-filters/components/DashboardFiltersProvider';
import { useDashboardChartConfiguration } from '@/page-layout/dashboard-filters/hooks/useDashboardChartConfiguration';
import { useDashboardChartFilterInput } from '@/page-layout/dashboard-filters/hooks/useDashboardChartFilterInput';
import { useDashboardChartFilterRules } from '@/page-layout/dashboard-filters/hooks/useDashboardChartFilterRules';
import { dashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/dashboardFilterOverridesFamilyState';
import { PageLayoutTestWrapper } from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { isDashboardInEditModeComponentState } from '@/page-layout/states/isDashboardInEditModeComponentState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { makeDraft } from '@/page-layout/testing/pageLayoutDraftFixtures';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore } from 'jotai';
import { type ChartFilter, FieldMetadataType } from 'twenty-shared/types';
import { ThemeProvider } from 'twenty-ui/theme';
import {
  FeatureFlagKey,
  type PageLayoutFilter,
  PageLayoutFilterType,
  PageLayoutType,
  ViewFilterOperand,
  WidgetConfigurationType,
} from '~/generated-metadata/graphql';
import {
  mockCurrentWorkspace,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';

jest.mock(
  '@/page-layout/hooks/usePageLayoutTabWithVisibleWidgetsOrThrow',
  () => ({
    usePageLayoutTabWithVisibleWidgetsOrThrow: (tabId: string) => ({
      widgets: [
        {
          id: `${tabId}-chart`,
          configuration: {
            configurationType: WidgetConfigurationType.BAR_CHART,
          },
        },
      ],
    }),
  }),
);

const reportingPeriodFilter: PageLayoutFilter = {
  id: 'reporting-period',
  type: PageLayoutFilterType.DATE,
  label: 'Reporting period',
  position: 0,
  defaultValue: { operand: ViewFilterOperand.IS_TODAY, value: '' },
  bindings: [
    {
      id: 'pipeline-binding',
      pageLayoutWidgetId: 'pipeline-chart',
      fieldMetadataId: 'close-date',
    },
    {
      id: 'team-binding',
      pageLayoutWidgetId: 'team-chart',
      fieldMetadataId: 'created-at',
    },
  ],
};

const DASHBOARD_ID = 'sales-dashboard';
const SAVED_CHART_CONFIGURATION: { timezone: string; filter?: ChartFilter } = {
  timezone: 'America/New_York',
};
const CHART_DATE_FIELDS = [
  { id: 'close-date', type: FieldMetadataType.DATE_TIME, isActive: true },
];

const ChartPreview = ({ widgetId }: { widgetId: string }) => {
  const chartFilterInput = useDashboardChartFilterInput(widgetId);
  const configuration = useDashboardChartConfiguration({
    widgetId,
    configuration: SAVED_CHART_CONFIGURATION,
    fieldMetadataItems: CHART_DATE_FIELDS,
  });

  return (
    <output>
      {configuration.timezone}{' '}
      {configuration.filter?.recordFilters?.[0].value ??
        chartFilterInput?.input.pageFilterValues[0].operand ??
        'All dates'}
    </output>
  );
};

const ChartRecordListRules = ({ widgetId }: { widgetId: string }) => {
  const dashboardRecordFilters = useDashboardChartFilterRules({
    widgetId,
    fieldMetadataItems: CHART_DATE_FIELDS,
  });

  return (
    <output>
      {dashboardRecordFilters
        .map(
          ({ fieldMetadataId, operand, value }) =>
            `${fieldMetadataId} ${operand} ${value}`,
        )
        .join(', ') || 'All dates'}
    </output>
  );
};

describe('dashboard date filters', () => {
  it('keeps the viewer selection across tabs and resets to the saved default', async () => {
    const user = userEvent.setup();
    const store = createStore();

    store.set(currentWorkspaceMemberState.atom, {
      ...mockedWorkspaceMemberData,
      timeZone: 'Asia/Kolkata',
    });
    store.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [
        { key: FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED, value: true },
      ],
    });

    const dashboard = (activeTabId: string) => (
      <PageLayoutTestWrapper store={store} instanceId={DASHBOARD_ID}>
        <ThemeProvider colorScheme="light">
          <DashboardFiltersProvider
            activeTabId={activeTabId}
            pageLayoutId={DASHBOARD_ID}
            filters={[reportingPeriodFilter]}
          >
            <ChartPreview widgetId={`${activeTabId}-chart`} />
          </DashboardFiltersProvider>
        </ThemeProvider>
      </PageLayoutTestWrapper>
    );

    const { rerender } = render(dashboard('pipeline'));

    expect(screen.getByRole('status')).toHaveTextContent(
      `Asia/Kolkata ${ViewFilterOperand.IS_TODAY}`,
    );

    await user.click(screen.getByRole('button', { name: /Reporting period/ }));
    await user.click(await screen.findByText(/Is today/));
    await user.click(await screen.findByText(/Is in past/));
    await user.keyboard('{Escape}');

    expect(screen.getByRole('status')).toHaveTextContent(
      ViewFilterOperand.IS_IN_PAST,
    );

    rerender(dashboard('summary'));
    expect(
      screen.queryByRole('group', { name: 'Dashboard filters' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Asia/Kolkata All dates',
    );

    rerender(dashboard('team'));
    expect(screen.getByRole('status')).toHaveTextContent(
      ViewFilterOperand.IS_IN_PAST,
    );

    act(() => {
      store.set(
        dashboardFilterOverridesFamilyState.atomFamily(
          `${mockedWorkspaceMemberData.id}:${DASHBOARD_ID}`,
        ),
        { [reportingPeriodFilter.id]: null },
      );
    });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Asia/Kolkata All dates',
    );

    await user.click(screen.getByRole('button', { name: 'Reset' }));

    expect(screen.getByRole('status')).toHaveTextContent(
      `Asia/Kolkata ${ViewFilterOperand.IS_TODAY}`,
    );
    expect(
      screen.queryByRole('button', { name: 'Reset' }),
    ).not.toBeInTheDocument();
  });

  it('filters the record list opened from a chart on the chart’s own date field', () => {
    const store = createStore();

    store.set(currentWorkspaceMemberState.atom, {
      ...mockedWorkspaceMemberData,
      timeZone: 'Asia/Kolkata',
    });

    const dashboard = (activeTabId: string) => (
      <PageLayoutTestWrapper store={store} instanceId={DASHBOARD_ID}>
        <ThemeProvider colorScheme="light">
          <DashboardFiltersProvider
            activeTabId={activeTabId}
            pageLayoutId={DASHBOARD_ID}
            filters={[
              {
                ...reportingPeriodFilter,
                defaultValue: {
                  operand: ViewFilterOperand.IS_BEFORE,
                  value: '2026-12-07',
                },
              },
            ]}
          >
            <ChartRecordListRules widgetId={`${activeTabId}-chart`} />
          </DashboardFiltersProvider>
        </ThemeProvider>
      </PageLayoutTestWrapper>
    );

    const { rerender } = render(dashboard('pipeline'));

    expect(screen.getByRole('status')).toHaveTextContent(
      `close-date ${ViewFilterOperand.IS_BEFORE} 2026-12-06T18:30:00Z`,
    );

    rerender(dashboard('summary'));

    expect(screen.getByRole('status')).toHaveTextContent('All dates');
  });

  it('uses the viewer’s midnight for a draft date rule in edit mode', () => {
    const store = createStore();

    store.set(currentWorkspaceMemberState.atom, {
      ...mockedWorkspaceMemberData,
      timeZone: 'Asia/Kolkata',
    });
    store.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [
        { key: FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED, value: true },
      ],
    });
    store.set(
      isDashboardInEditModeComponentState.atomFamily({
        instanceId: DASHBOARD_ID,
      }),
      true,
    );
    store.set(
      pageLayoutDraftComponentState.atomFamily({ instanceId: DASHBOARD_ID }),
      {
        ...makeDraft([]),
        type: PageLayoutType.DASHBOARD,
        filters: [
          {
            ...reportingPeriodFilter,
            defaultValue: {
              operand: ViewFilterOperand.IS_BEFORE,
              value: '2026-12-07',
            },
          },
        ],
      },
    );

    render(
      <PageLayoutTestWrapper store={store} instanceId={DASHBOARD_ID}>
        <ChartPreview widgetId="pipeline-chart" />
      </PageLayoutTestWrapper>,
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'Asia/Kolkata 2026-12-06T18:30:00Z',
    );
  });
});
