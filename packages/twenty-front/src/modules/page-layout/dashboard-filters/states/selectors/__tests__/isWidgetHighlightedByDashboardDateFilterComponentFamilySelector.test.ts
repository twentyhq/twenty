import { createStore } from 'jotai';

import { dashboardDateFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterEditingIdComponentState';
import { isWidgetHighlightedByDashboardDateFilterComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/isWidgetHighlightedByDashboardDateFilterComponentFamilySelector';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { makeDraft } from '@/page-layout/testing/pageLayoutDraftFixtures';
import { type PageLayoutSidePanelPage } from '@/side-panel/pages/page-layout/types/PageLayoutSidePanelPage';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { SidePanelPages } from 'twenty-shared/types';
import { IconCalendarEvent } from 'twenty-ui/icon';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

const INSTANCE_ID = 'dashboard';
const BOUND_CHART_ID = 'pipeline-chart';
const OTHER_CHART_ID = 'revenue-chart';

const openSidePanelPage = ({
  store,
  page,
  pageLayoutId = INSTANCE_ID,
}: {
  store: ReturnType<typeof createStore>;
  page: PageLayoutSidePanelPage;
  pageLayoutId?: string;
}) => {
  store.set(isSidePanelOpenedState.atom, true);
  store.set(sidePanelNavigationStackState.atom, [
    {
      page,
      pageTitle: 'Reporting period',
      pageIcon: IconCalendarEvent,
      pageId: 'side-panel-page',
      pageLayoutSidePanelTarget: {
        pageLayoutId,
        targetRecordIdentifier: {
          id: 'dashboard-record',
          targetObjectNameSingular: 'dashboard',
        },
      },
    },
  ]);
};

const isHighlighted = ({
  store,
  widgetId,
}: {
  store: ReturnType<typeof createStore>;
  widgetId: string;
}) =>
  store.get(
    isWidgetHighlightedByDashboardDateFilterComponentFamilySelector.selectorFamily(
      { instanceId: INSTANCE_ID, familyKey: widgetId },
    ),
  );

describe('isWidgetHighlightedByDashboardDateFilterComponentFamilySelector', () => {
  let store: ReturnType<typeof createStore>;

  beforeEach(() => {
    store = createStore();
    store.set(
      pageLayoutDraftComponentState.atomFamily({ instanceId: INSTANCE_ID }),
      {
        ...makeDraft([]),
        filters: [
          {
            id: 'reporting-period',
            type: PageLayoutFilterType.DATE,
            label: 'Reporting period',
            position: 0,
            bindings: [
              {
                id: 'reporting-period-binding',
                pageLayoutWidgetId: BOUND_CHART_ID,
                fieldMetadataId: 'close-date',
              },
            ],
          },
          {
            id: 'created-at',
            type: PageLayoutFilterType.DATE,
            label: 'Created at',
            position: 1,
            bindings: [
              {
                id: 'created-at-binding',
                pageLayoutWidgetId: OTHER_CHART_ID,
                fieldMetadataId: 'created-at',
              },
            ],
          },
        ],
      },
    );
    store.set(
      dashboardDateFilterEditingIdComponentState.atomFamily({
        instanceId: INSTANCE_ID,
      }),
      'reporting-period',
    );
  });

  it('highlights only the charts bound to the filter whose settings are open', () => {
    openSidePanelPage({
      store,
      page: SidePanelPages.DashboardDateFilterSettings,
    });

    expect(isHighlighted({ store, widgetId: BOUND_CHART_ID })).toBe(true);
    expect(isHighlighted({ store, widgetId: OTHER_CHART_ID })).toBe(false);
  });

  it('highlights nothing once the side panel is closed', () => {
    openSidePanelPage({
      store,
      page: SidePanelPages.DashboardDateFilterSettings,
    });
    store.set(isSidePanelOpenedState.atom, false);

    expect(isHighlighted({ store, widgetId: BOUND_CHART_ID })).toBe(false);
  });

  it('highlights nothing on another side panel page', () => {
    openSidePanelPage({
      store,
      page: SidePanelPages.DashboardChartSettings,
    });

    expect(isHighlighted({ store, widgetId: BOUND_CHART_ID })).toBe(false);
  });

  it('highlights nothing when the settings belong to another dashboard', () => {
    openSidePanelPage({
      store,
      page: SidePanelPages.DashboardDateFilterSettings,
      pageLayoutId: 'other-dashboard',
    });

    expect(isHighlighted({ store, widgetId: BOUND_CHART_ID })).toBe(false);
  });
});
