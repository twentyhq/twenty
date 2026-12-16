import { dashboardFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardFilterEditingIdComponentState';
import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { createAtomComponentFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilySelector';
import { SidePanelPages } from 'twenty-shared/types';

export const isWidgetHighlightedByDashboardFilterComponentFamilySelector =
  createAtomComponentFamilySelector<boolean, string>({
    key: 'isWidgetHighlightedByDashboardFilterComponentFamilySelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      ({ instanceId, familyKey }) =>
      ({ get }) => {
        const activePage = get(sidePanelNavigationStackState).at(-1);

        if (
          !get(isSidePanelOpenedState) ||
          activePage?.page !== SidePanelPages.DashboardFilterSettings ||
          activePage.pageLayoutSidePanelTarget.pageLayoutId !== instanceId
        ) {
          return false;
        }

        const editingFilterId = get(dashboardFilterEditingIdComponentState, {
          instanceId,
        });

        return get(dashboardDraftFiltersComponentSelector, { instanceId })
          .filter(({ id }) => id === editingFilterId)
          .some(({ bindings }) =>
            bindings.some(
              ({ pageLayoutWidgetId }) => pageLayoutWidgetId === familyKey,
            ),
          );
      },
  });
