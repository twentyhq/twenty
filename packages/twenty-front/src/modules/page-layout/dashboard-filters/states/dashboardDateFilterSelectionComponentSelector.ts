import { dashboardDateFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterEditingIdComponentState';
import { getDraftPageLayoutFilters } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutFilters';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const dashboardDateFilterSelectionComponentSelector =
  createAtomComponentSelector<{
    filterId: string;
    widgetIds: ReadonlySet<string>;
  } | null>({
    key: 'dashboardDateFilterSelectionComponentSelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      (componentStateKey) =>
      ({ get }) => {
        const activePage = get(sidePanelNavigationStackState).at(-1);

        if (
          !get(isSidePanelOpenedState) ||
          activePage?.page !== SidePanelPages.DashboardDateFilterSettings ||
          activePage.pageLayoutSidePanelTarget.pageLayoutId !==
            componentStateKey.instanceId
        ) {
          return null;
        }

        const selectedFilterId = get(
          dashboardDateFilterEditingIdComponentState,
          componentStateKey,
        );
        const draft = get(pageLayoutDraftComponentState, componentStateKey);
        const filter = getDraftPageLayoutFilters(draft).find(
          ({ input }) => input.id === selectedFilterId,
        );

        if (!isDefined(filter)) {
          return null;
        }

        return {
          filterId: filter.input.id,
          widgetIds: new Set(
            filter.bindings.map(({ pageLayoutWidgetId }) => pageLayoutWidgetId),
          ),
        };
      },
  });
