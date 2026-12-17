import { renderHook } from '@testing-library/react';
import { createStore } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { FeatureFlagKey } from 'twenty-shared/types';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useDashboardWidgetRecordFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardWidgetRecordFilters';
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
  PageLayoutWidth,
} from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';
import {
  mockCurrentWorkspace,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

const opportunityObjectMetadataItem =
  getMockObjectMetadataItemOrThrow('opportunity');

const closeDateField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: opportunityObjectMetadataItem,
  fieldName: 'closeDate',
});

const PAGE_LAYOUT_ID = 'dashboard';
const WIDGET_ID = 'pipeline-chart';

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
      bindings: [
        {
          id: 'binding',
          pageLayoutWidgetId: WIDGET_ID,
          fieldMetadataId: closeDateField.id,
        },
      ],
    },
  ],
};

const renderWidgetRecordFilters = ({
  isDashboardFiltersEnabled = true,
  isInEditMode,
  search = '',
}: {
  isDashboardFiltersEnabled?: boolean;
  isInEditMode: boolean;
  search?: string;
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
  setTestObjectMetadataItemsInMetadataStore(
    store,
    getTestEnrichedObjectMetadataItemsMock(),
  );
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
    <MemoryRouter initialEntries={[{ pathname: '/', search }]}>
      <PageLayoutTestWrapper
        instanceId={PAGE_LAYOUT_ID}
        layoutType={PageLayoutType.DASHBOARD}
        store={store}
      >
        {children}
      </PageLayoutTestWrapper>
    </MemoryRouter>
  );

  return renderHook(
    () =>
      useDashboardWidgetRecordFilters({
        widgetId: WIDGET_ID,
        fieldMetadataItems: opportunityObjectMetadataItem.fields,
      }),
    { wrapper },
  ).result.current;
};

describe('useDashboardWidgetRecordFilters', () => {
  it('should filter on the saved value', () => {
    expect(renderWidgetRecordFilters({ isInEditMode: false })).toEqual([
      {
        fieldMetadataId: closeDateField.id,
        operand: ViewFilterOperand.IS_IN_PAST,
        value: '',
      },
    ]);
  });

  it('should filter on the value picked in the URL', () => {
    expect(
      renderWidgetRecordFilters({
        isInEditMode: false,
        search: '?pageLayoutFilter[reporting-period][IS_TODAY]=',
      }),
    ).toEqual([
      {
        fieldMetadataId: closeDateField.id,
        operand: ViewFilterOperand.IS_TODAY,
        value: '',
      },
    ]);
  });

  it('should filter on the draft value in edit mode', () => {
    expect(renderWidgetRecordFilters({ isInEditMode: true })).toEqual([
      {
        fieldMetadataId: closeDateField.id,
        operand: ViewFilterOperand.IS_TODAY,
        value: '',
      },
    ]);
  });

  it('should not filter when dashboard filters are disabled', () => {
    expect(
      renderWidgetRecordFilters({
        isDashboardFiltersEnabled: false,
        isInEditMode: true,
      }),
    ).toEqual([]);
  });
});
