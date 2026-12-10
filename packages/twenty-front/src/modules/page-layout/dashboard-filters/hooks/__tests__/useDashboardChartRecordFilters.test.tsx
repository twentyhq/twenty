import { renderHook } from '@testing-library/react';
import { createStore } from 'jotai';
import { type ReactNode } from 'react';
import { FeatureFlagKey, FieldMetadataType } from 'twenty-shared/types';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useDashboardChartRecordFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardChartRecordFilters';
import { PageLayoutTestWrapper } from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { isDashboardInEditModeComponentState } from '@/page-layout/states/isDashboardInEditModeComponentState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { makeDraft } from '@/page-layout/testing/pageLayoutDraftFixtures';
import { type PageLayout } from '@/page-layout/types/PageLayout';
import { toDraftPageLayout } from '@/page-layout/utils/toDraftPageLayout';
import {
  PageLayoutFilterType,
  PageLayoutType,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';
import {
  mockCurrentWorkspace,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';

const PAGE_LAYOUT_ID = 'dashboard';
const CHART_ID = 'pipeline-chart';

const FIELD_METADATA_ITEMS = [
  { id: 'close-date', type: FieldMetadataType.DATE, isActive: true },
];

const pageLayout: PageLayout = {
  ...makeDraft([]),
  id: PAGE_LAYOUT_ID,
  type: PageLayoutType.DASHBOARD,
  applicationId: '',
  isFullWidth: true,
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
      bindings: [
        {
          id: 'binding',
          pageLayoutWidgetId: CHART_ID,
          fieldMetadataId: 'close-date',
        },
      ],
    },
  ],
};

const renderChartRecordFilters = ({
  isDashboardFiltersEnabled = true,
  isInEditMode,
}: {
  isDashboardFiltersEnabled?: boolean;
  isInEditMode: boolean;
}) => {
  const store = createStore();
  const draftPageLayout = toDraftPageLayout(pageLayout);

  store.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    featureFlags: [
      {
        key: FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED,
        value: isDashboardFiltersEnabled,
      },
    ],
  });
  store.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);
  store.set(
    pageLayoutPersistedComponentState.atomFamily({
      instanceId: PAGE_LAYOUT_ID,
    }),
    pageLayout,
  );
  store.set(
    pageLayoutDraftComponentState.atomFamily({ instanceId: PAGE_LAYOUT_ID }),
    {
      ...draftPageLayout,
      filters: draftPageLayout.filters?.map((filter) => ({
        ...filter,
        defaultValue: { operand: ViewFilterOperand.IS_TODAY, value: '' },
      })),
    },
  );
  store.set(
    isDashboardInEditModeComponentState.atomFamily({
      instanceId: PAGE_LAYOUT_ID,
    }),
    isInEditMode,
  );

  const wrapper = ({ children }: { children: ReactNode }) => (
    <PageLayoutTestWrapper
      instanceId={PAGE_LAYOUT_ID}
      layoutType={PageLayoutType.DASHBOARD}
      store={store}
    >
      {children}
    </PageLayoutTestWrapper>
  );

  return renderHook(
    () =>
      useDashboardChartRecordFilters({
        widgetId: CHART_ID,
        fieldMetadataItems: FIELD_METADATA_ITEMS,
      }),
    { wrapper },
  );
};

describe('useDashboardChartRecordFilters', () => {
  it('should filter on the saved value', () => {
    expect(
      renderChartRecordFilters({ isInEditMode: false }).result.current,
    ).toEqual([
      {
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_IN_PAST,
        value: '',
      },
    ]);
  });

  it('should filter on the draft value in edit mode', () => {
    expect(
      renderChartRecordFilters({ isInEditMode: true }).result.current,
    ).toEqual([
      {
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_TODAY,
        value: '',
      },
    ]);
  });

  it('should not filter when dashboard filters are disabled', () => {
    expect(
      renderChartRecordFilters({
        isDashboardFiltersEnabled: false,
        isInEditMode: true,
      }).result.current,
    ).toEqual([]);
  });

  it.each([
    { mode: 'view mode', isDashboardFiltersEnabled: true, isInEditMode: false },
    { mode: 'edit mode', isDashboardFiltersEnabled: true, isInEditMode: true },
    {
      mode: 'dashboard filters off',
      isDashboardFiltersEnabled: false,
      isInEditMode: false,
    },
  ])(
    'should keep the same filters across renders in $mode',
    ({ isDashboardFiltersEnabled, isInEditMode }) => {
      const { result, rerender } = renderChartRecordFilters({
        isDashboardFiltersEnabled,
        isInEditMode,
      });
      const firstRecordFilters = result.current;

      rerender();

      expect(result.current).toBe(firstRecordFilters);
    },
  );
});
