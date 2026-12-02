import { dashboardPageLayoutIdsInEditModeState } from '@/page-layout/states/dashboardPageLayoutIdsInEditModeState';
import { createAtomWritableFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomWritableFamilySelector';

export const isDashboardInEditModeFamilySelector =
  createAtomWritableFamilySelector<boolean, string>({
    key: 'isDashboardInEditModeFamilySelector',
    get:
      (pageLayoutId) =>
      ({ get }) =>
        get(dashboardPageLayoutIdsInEditModeState).includes(pageLayoutId),
    set:
      (pageLayoutId) =>
      ({ get, set }, isInEditMode) => {
        const editingIds = get(dashboardPageLayoutIdsInEditModeState);

        if (editingIds.includes(pageLayoutId) === isInEditMode) {
          return;
        }

        set(
          dashboardPageLayoutIdsInEditModeState,
          isInEditMode
            ? [...editingIds, pageLayoutId]
            : editingIds.filter((id) => id !== pageLayoutId),
        );
      },
  });
