import { dashboardDateFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterEditingIdComponentState';
import { dashboardDraftDateFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftDateFiltersComponentSelector';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { createAtomComponentFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilySelector';
import { SidePanelPages } from 'twenty-shared/types';

export const isWidgetHighlightedByDashboardDateFilterComponentFamilySelector =
  createAtomComponentFamilySelector<boolean, string>({
    key: 'isWidgetHighlightedByDashboardDateFilterComponentFamilySelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      ({ instanceId, familyKey }) =>
      ({ get }) => {
        const activePage = get(sidePanelNavigationStackState).at(-1);

        if (
          !get(isSidePanelOpenedState) ||
          activePage?.page !== SidePanelPages.DashboardDateFilterSettings ||
          activePage.pageLayoutSidePanelTarget.pageLayoutId !== instanceId
        ) {
          return false;
        }

        const editingFilterId = get(
          dashboardDateFilterEditingIdComponentState,
          { instanceId },
        );

        return get(dashboardDraftDateFiltersComponentSelector, { instanceId })
          .filter(({ id }) => id === editingFilterId)
          .some(({ bindings }) =>
            bindings.some(
              ({ pageLayoutWidgetId }) => pageLayoutWidgetId === familyKey,
            ),
          );
      },
  });
