import { useEffect } from 'react';

import { useIsSettingsPage } from '@/navigation/hooks/useIsSettingsPage';
import { isSettingsOpenedFromNavigationMenuState } from '@/navigation/states/isSettingsOpenedFromNavigationMenuState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

export const IsSettingsOpenedFromNavigationMenuResetEffect = () => {
  const isSettingsPage = useIsSettingsPage();
  const setIsSettingsOpenedFromNavigationMenu = useSetAtomState(
    isSettingsOpenedFromNavigationMenuState,
  );

  useEffect(() => {
    if (!isSettingsPage) {
      setIsSettingsOpenedFromNavigationMenu(false);
    }
  }, [isSettingsPage, setIsSettingsOpenedFromNavigationMenu]);

  return null;
};
