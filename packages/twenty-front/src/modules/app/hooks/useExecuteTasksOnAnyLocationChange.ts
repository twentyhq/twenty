import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { currentPageLayoutIdState } from '@/page-layout/states/currentPageLayoutIdState';
import { resetPageLayoutDraft } from '@/page-layout/utils/resetPageLayoutDraft';
import { useCloseAnyOpenDropdown } from '@/ui/layout/dropdown/hooks/useCloseAnyOpenDropdown';

export const useExecuteTasksOnAnyLocationChange = () => {
  const store = useStore();
  const { closeAnyOpenDropdown } = useCloseAnyOpenDropdown();

  const executeTasksOnAnyLocationChange = () => {
    closeAnyOpenDropdown();

    const pageLayoutId = store.get(currentPageLayoutIdState.atom);
    if (
      isDefined(pageLayoutId) &&
      !store.get(isLayoutCustomizationModeEnabledState.atom)
    ) {
      resetPageLayoutDraft({ store, pageLayoutId });
      store.set(currentPageLayoutIdState.atom, null);
    }
  };

  return { executeTasksOnAnyLocationChange };
};
