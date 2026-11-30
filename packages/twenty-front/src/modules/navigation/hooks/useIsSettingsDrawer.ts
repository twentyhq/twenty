import { matchPath, useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

import { useIsSettingsPage } from '@/navigation/hooks/useIsSettingsPage';
import { currentMobileNavigationDrawerState } from '@/navigation/states/currentMobileNavigationDrawerState';
import { settingsPathOpenedFromNavigationMenuState } from '@/navigation/states/settingsPathOpenedFromNavigationMenuState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useIsSettingsDrawer = () => {
  const isMobile = useIsMobile();
  const { pathname } = useLocation();
  const isSettingsPage = useIsSettingsPage();
  const currentMobileNavigationDrawer = useAtomStateValue(
    currentMobileNavigationDrawerState,
  );
  const settingsPathOpenedFromNavigationMenu = useAtomStateValue(
    settingsPathOpenedFromNavigationMenuState,
  );

  const isOnSettingsPageOpenedFromNavigationMenu =
    isDefined(settingsPathOpenedFromNavigationMenu) &&
    isDefined(
      matchPath(
        { path: settingsPathOpenedFromNavigationMenu, end: false },
        pathname,
      ),
    );

  return (
    (isSettingsPage && !isOnSettingsPageOpenedFromNavigationMenu) ||
    (isMobile && currentMobileNavigationDrawer === 'settings')
  );
};
