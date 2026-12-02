import { useStore } from 'jotai';
import { useCallback } from 'react';

import { useCloseSidePanelMenu } from '@/side-panel/hooks/useCloseSidePanelMenu';
import { useNavigateSidePanel } from '@/side-panel/hooks/useNavigateSidePanel';
import { useOpenSidePanelMenu } from '@/side-panel/hooks/useOpenSidePanelMenu';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelSearchObjectFilterState } from '@/side-panel/states/sidePanelSearchObjectFilterState';
import { sidePanelSearchState } from '@/side-panel/states/sidePanelSearchState';

export const useSidePanelMenu = () => {
  const store = useStore();
  const { closeSidePanelMenu } = useCloseSidePanelMenu();
  const { openSidePanelMenu } = useOpenSidePanelMenu();
  const { navigateSidePanel } = useNavigateSidePanel();

  const toggleSidePanelMenu = useCallback(() => {
    const isSidePanelOpened = store.get(isSidePanelOpenedState.atom);

    store.set(sidePanelSearchState.atom, '');
    store.set(sidePanelSearchObjectFilterState.atom, null);

    if (isSidePanelOpened) {
      closeSidePanelMenu();
    } else {
      openSidePanelMenu();
    }
  }, [closeSidePanelMenu, openSidePanelMenu, store]);

  return {
    openSidePanelMenu,
    closeSidePanelMenu,
    navigateSidePanelMenu: navigateSidePanel,
    toggleSidePanelMenu,
  };
};
