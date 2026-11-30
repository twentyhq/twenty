import { useEffect } from 'react';

import { useIsSettingsPage } from '@/navigation/hooks/useIsSettingsPage';
import { settingsPathOpenedFromNavigationMenuState } from '@/navigation/states/settingsPathOpenedFromNavigationMenuState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

export const SettingsPathOpenedFromNavigationMenuResetEffect = () => {
  const isSettingsPage = useIsSettingsPage();
  const setSettingsPathOpenedFromNavigationMenu = useSetAtomState(
    settingsPathOpenedFromNavigationMenuState,
  );

  useEffect(() => {
    if (!isSettingsPage) {
      setSettingsPathOpenedFromNavigationMenu(null);
    }
  }, [isSettingsPage, setSettingsPathOpenedFromNavigationMenu]);

  return null;
};
