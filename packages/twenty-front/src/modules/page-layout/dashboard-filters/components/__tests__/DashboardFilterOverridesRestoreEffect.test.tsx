import { renderHook } from '@testing-library/react';
import { createStore } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { FeatureFlagKey } from 'twenty-shared/types';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { DashboardFilterOverridesRestoreEffect } from '@/page-layout/dashboard-filters/components/DashboardFilterOverridesRestoreEffect';
import { lastDashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/lastDashboardFilterOverridesFamilyState';
import { PageLayoutTestWrapper } from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { makeDraft } from '@/page-layout/testing/pageLayoutDraftFixtures';
import { type PageLayout } from '@/page-layout/types/PageLayout';
import {
  PageLayoutFilterType,
  PageLayoutType,
  PageLayoutWidth,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const PAGE_LAYOUT_ID = 'dashboard';

const pageLayout: PageLayout = {
  ...makeDraft([]),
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
      id: 'reporting-period',
      type: PageLayoutFilterType.DATE,
      label: 'Reporting period',
      position: 0,
      defaultValue: { operand: ViewFilterOperand.IS_IN_PAST, value: '' },
      bindings: [],
    },
  ],
};

const renderRestoreEffect = ({
  search,
  lastDashboardFilterOverrides,
}: {
  search: string;
  lastDashboardFilterOverrides: Record<
    string,
    { operand: ViewFilterOperand; value: string }
  >;
}) => {
  const store = createStore();

  store.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    featureFlags: [
      { key: FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED, value: true },
    ],
  });
  store.set(
    pageLayoutPersistedComponentState.atomFamily({
      instanceId: PAGE_LAYOUT_ID,
    }),
    pageLayout,
  );
  store.set(
    lastDashboardFilterOverridesFamilyState.atomFamily(PAGE_LAYOUT_ID),
    lastDashboardFilterOverrides,
  );

  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[{ pathname: '/', search }]}>
      <PageLayoutTestWrapper
        instanceId={PAGE_LAYOUT_ID}
        layoutType={PageLayoutType.DASHBOARD}
        store={store}
      >
        <DashboardFilterOverridesRestoreEffect />
        {children}
      </PageLayoutTestWrapper>
    </MemoryRouter>
  );

  const { result } = renderHook(() => useLocation().search, { wrapper });

  return {
    search: decodeURIComponent(result.current),
    lastDashboardFilterOverrides: store.get(
      lastDashboardFilterOverridesFamilyState.atomFamily(PAGE_LAYOUT_ID),
    ),
  };
};

describe('DashboardFilterOverridesRestoreEffect', () => {
  it('should restore the last picks of this browser tab when the URL has none', () => {
    expect(
      renderRestoreEffect({
        search: '?viewId=view',
        lastDashboardFilterOverrides: {
          'reporting-period': {
            operand: ViewFilterOperand.IS_TODAY,
            value: '',
          },
        },
      }).search,
    ).toBe('?viewId=view&pageLayoutFilter[reporting-period][IS_TODAY]=');
  });

  it('should keep the URL picks and remember them', () => {
    expect(
      renderRestoreEffect({
        search: '?pageLayoutFilter[reporting-period][IS_IN_FUTURE]=',
        lastDashboardFilterOverrides: {
          'reporting-period': {
            operand: ViewFilterOperand.IS_TODAY,
            value: '',
          },
        },
      }),
    ).toEqual({
      search: '?pageLayoutFilter[reporting-period][IS_IN_FUTURE]=',
      lastDashboardFilterOverrides: {
        'reporting-period': {
          operand: ViewFilterOperand.IS_IN_FUTURE,
          value: '',
        },
      },
    });
  });
});
