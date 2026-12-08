import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { FeatureFlagKey } from 'twenty-shared/types';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useDashboardChartConfiguration } from '@/page-layout/dashboard-filters/hooks/useDashboardChartConfiguration';
import { LayoutRenderingProvider } from '@/ui/layout/contexts/LayoutRenderingContext';
import { PageLayoutType } from '~/generated-metadata/graphql';
import {
  mockCurrentWorkspace,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';

const SAVED_CONFIGURATION = { timezone: 'Europe/Paris' };

const renderChartConfiguration = ({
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
    timeZone: 'Asia/Kolkata',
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
    () =>
      useDashboardChartConfiguration({ configuration: SAVED_CONFIGURATION }),
    { wrapper },
  ).result.current;
};

describe('useDashboardChartConfiguration', () => {
  it.each([PageLayoutType.DASHBOARD, PageLayoutType.STANDALONE_PAGE])(
    'should use the viewer time zone on a %s',
    (layoutType) => {
      expect(
        renderChartConfiguration({
          isDashboardFiltersEnabled: true,
          layoutType,
        }),
      ).toEqual({ timezone: 'Asia/Kolkata' });
    },
  );

  it('should keep the saved time zone when dashboard filters are disabled', () => {
    expect(
      renderChartConfiguration({
        isDashboardFiltersEnabled: false,
        layoutType: PageLayoutType.DASHBOARD,
      }),
    ).toBe(SAVED_CONFIGURATION);
  });

  it('should keep the saved time zone on a record page', () => {
    expect(
      renderChartConfiguration({
        isDashboardFiltersEnabled: true,
        layoutType: PageLayoutType.RECORD_PAGE,
      }),
    ).toBe(SAVED_CONFIGURATION);
  });
});
