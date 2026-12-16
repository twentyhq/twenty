import { createStore } from 'jotai';

import { dashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/dashboardFilterOverridesFamilyState';
import { dashboardWidgetFilterValuesComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardWidgetFilterValuesComponentFamilySelector';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { makeDraft } from '@/page-layout/testing/pageLayoutDraftFixtures';
import {
  PageLayoutFilterType,
  PageLayoutType,
  ViewFilterOperand,
  PageLayoutWidth,
} from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';

const INSTANCE_ID = 'dashboard-instance';
const PAGE_LAYOUT_ID = 'dashboard';
const WIDGET_ID = 'pipeline-chart';

const getWidgetFilterValues = (store: ReturnType<typeof createStore>) =>
  store.get(
    dashboardWidgetFilterValuesComponentFamilySelector.selectorFamily({
      instanceId: INSTANCE_ID,
      familyKey: WIDGET_ID,
    }),
  );

describe('dashboardWidgetFilterValuesComponentFamilySelector', () => {
  const store = createStore();

  beforeEach(() => {
    store.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: INSTANCE_ID,
      }),
      {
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
                fieldMetadataId: 'close-date',
              },
            ],
          },
        ],
      },
    );
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should use the saved value when the viewer picked nothing', () => {
    store.set(
      dashboardFilterOverridesFamilyState.atomFamily(PAGE_LAYOUT_ID),
      {},
    );

    expect(getWidgetFilterValues(store)).toEqual([
      {
        pageLayoutFilterId: 'reporting-period',
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_IN_PAST,
        value: '',
      },
    ]);
  });

  it('should use the value the viewer picked for this dashboard', () => {
    store.set(dashboardFilterOverridesFamilyState.atomFamily(PAGE_LAYOUT_ID), {
      'reporting-period': { operand: ViewFilterOperand.IS_TODAY, value: '' },
    });
    store.set(dashboardFilterOverridesFamilyState.atomFamily('other'), {
      'reporting-period': {
        operand: ViewFilterOperand.IS_IN_FUTURE,
        value: '',
      },
    });

    expect(getWidgetFilterValues(store)).toEqual([
      {
        pageLayoutFilterId: 'reporting-period',
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_TODAY,
        value: '',
      },
    ]);
  });
});
