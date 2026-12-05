import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { DashboardFiltersProvider } from '@/page-layout/dashboard-filters/components/DashboardFiltersProvider';
import { useDashboardChartFilterInput } from '@/page-layout/dashboard-filters/hooks/useDashboardChartFilterInput';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { ThemeProvider } from 'twenty-ui/theme';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
  ViewFilterOperand,
  WidgetConfigurationType,
} from '~/generated-metadata/graphql';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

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

const ChartPreview = ({ widgetId }: { widgetId: string }) => {
  const chartFilterInput = useDashboardChartFilterInput(widgetId);

  return (
    <output>
      {chartFilterInput?.input.pageFilterValues[0].operand ?? 'All dates'}
    </output>
  );
};

describe('dashboard date filters', () => {
  it('keeps the viewer selection across tabs and resets to the saved default', async () => {
    const user = userEvent.setup();
    const store = createStore();

    store.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);

    const dashboard = (activeTabId: string) => (
      <Provider store={store}>
        <ThemeProvider colorScheme="light">
          <DashboardFiltersProvider
            activeTabId={activeTabId}
            pageLayoutId="sales-dashboard"
            filters={[reportingPeriodFilter]}
          >
            <ChartPreview widgetId={`${activeTabId}-chart`} />
          </DashboardFiltersProvider>
        </ThemeProvider>
      </Provider>
    );

    const { rerender } = render(dashboard('pipeline'));

    expect(screen.getByRole('status')).toHaveTextContent(
      ViewFilterOperand.IS_TODAY,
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
    expect(screen.getByRole('status')).toHaveTextContent('All dates');

    rerender(dashboard('team'));
    expect(screen.getByRole('status')).toHaveTextContent(
      ViewFilterOperand.IS_IN_PAST,
    );

    await user.click(screen.getByRole('button', { name: 'Reset' }));

    expect(screen.getByRole('status')).toHaveTextContent(
      ViewFilterOperand.IS_TODAY,
    );
    expect(
      screen.queryByRole('button', { name: 'Reset' }),
    ).not.toBeInTheDocument();
  });
});
