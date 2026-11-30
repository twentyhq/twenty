import { useIsMobile } from 'twenty-ui/utilities';

import { useIsSettingsPage } from '@/navigation/hooks/useIsSettingsPage';
import { currentMobileNavigationDrawerState } from '@/navigation/states/currentMobileNavigationDrawerState';
import { isSettingsOpenedFromNavigationMenuState } from '@/navigation/states/isSettingsOpenedFromNavigationMenuState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useIsSettingsDrawer = () => {
  const isMobile = useIsMobile();
  const isSettingsPage = useIsSettingsPage();
  const currentMobileNavigationDrawer = useAtomStateValue(
    currentMobileNavigationDrawerState,
  );
  const isSettingsOpenedFromNavigationMenu = useAtomStateValue(
    isSettingsOpenedFromNavigationMenuState,
  );

  return (
    (isSettingsPage && !isSettingsOpenedFromNavigationMenu) ||
    (isMobile && currentMobileNavigationDrawer === 'settings')
  );
};
