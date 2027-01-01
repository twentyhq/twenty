import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { CalendarStartDay } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useDashboardChartFirstDayOfTheWeek } from '@/page-layout/dashboard-filters/hooks/useDashboardChartFirstDayOfTheWeek';
import { LayoutRenderingProvider } from '@/ui/layout/contexts/LayoutRenderingContext';
import { PageLayoutType } from '~/generated-metadata/graphql';
import {
  mockCurrentWorkspace,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';

const SAVED_FIRST_DAY_OF_THE_WEEK = CalendarStartDay.MONDAY;

const renderChartFirstDayOfTheWeek = ({
  isDashboardFiltersEnabled,
  layoutType,
}: {
  isDashboardFiltersEnabled: boolean;
  layoutType: PageLayoutType;
}) => {
  const store = createStore();

  store.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    featureFlags: [
      {
        key: FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED,
        value: isDashboardFiltersEnabled,
      },
    ],
  });
  store.set(currentWorkspaceMemberState.atom, {
    ...mockedWorkspaceMemberData,
    calendarStartDay: CalendarStartDay.SUNDAY,
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={store}>
      <LayoutRenderingProvider
        value={{ targetRecordIdentifier: undefined, layoutType }}
      >
        {children}
      </LayoutRenderingProvider>
    </JotaiProvider>
  );

  return renderHook(
    () => useDashboardChartFirstDayOfTheWeek(SAVED_FIRST_DAY_OF_THE_WEEK),
    {
      wrapper,
    },
  ).result.current;
};

describe('useDashboardChartFirstDayOfTheWeek', () => {
  it.each([PageLayoutType.DASHBOARD, PageLayoutType.STANDALONE_PAGE])(
    'should use the viewer week start on a %s',
    (layoutType) => {
      expect(
        renderChartFirstDayOfTheWeek({
          isDashboardFiltersEnabled: true,
          layoutType,
        }),
      ).toBe(CalendarStartDay.SUNDAY);
    },
  );

  it('should keep the saved week start when dashboard filters are disabled', () => {
    expect(
      renderChartFirstDayOfTheWeek({
        isDashboardFiltersEnabled: false,
        layoutType: PageLayoutType.DASHBOARD,
      }),
    ).toBe(SAVED_FIRST_DAY_OF_THE_WEEK);
  });

  it('should keep the saved week start on a record page', () => {
    expect(
      renderChartFirstDayOfTheWeek({
        isDashboardFiltersEnabled: true,
        layoutType: PageLayoutType.RECORD_PAGE,
      }),
    ).toBe(SAVED_FIRST_DAY_OF_THE_WEEK);
  });
});
