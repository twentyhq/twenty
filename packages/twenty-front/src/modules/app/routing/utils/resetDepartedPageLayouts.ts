import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { currentPageLayoutIdsSelector } from '@/app/routing/states/currentPageLayoutIdsSelector';
import { sidePanelDashboardPageLayoutIdSelector } from '@/side-panel/routing/states/sidePanelDashboardPageLayoutIdSelector';
import { type getDefaultStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';
import { resetPageLayoutDraft } from '@/page-layout/utils/resetPageLayoutDraft';

export const resetDepartedPageLayouts = ({
  store,
  previousLayoutIds,
}: {
  store: ReturnType<typeof getDefaultStore>;
  previousLayoutIds: (string | null)[];
}) => {
  if (store.get(isLayoutCustomizationModeEnabledState.atom)) {
    return;
  }

  const { first, second } = store.get(currentPageLayoutIdsSelector.atom);
  const retainedLayoutIds = new Set([
    first,
    second,
    store.get(sidePanelDashboardPageLayoutIdSelector.atom),
  ]);

  for (const pageLayoutId of new Set(previousLayoutIds)) {
    if (isDefined(pageLayoutId) && !retainedLayoutIds.has(pageLayoutId)) {
      resetPageLayoutDraft({ store, pageLayoutId });
    }
  }
};
