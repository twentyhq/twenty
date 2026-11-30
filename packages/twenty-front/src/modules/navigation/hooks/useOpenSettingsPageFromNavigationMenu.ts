import { useNavigate } from 'react-router-dom';

import { useOpenSettingsMenu } from '@/navigation/hooks/useOpenSettings';
import { isSettingsOpenedFromNavigationMenuState } from '@/navigation/states/isSettingsOpenedFromNavigationMenuState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

export const useOpenSettingsPageFromNavigationMenu = () => {
  const navigate = useNavigate();
  const { openSettingsMenu } = useOpenSettingsMenu();
  const setIsSettingsOpenedFromNavigationMenu = useSetAtomState(
    isSettingsOpenedFromNavigationMenuState,
  );

  const openSettingsPageFromNavigationMenu = (settingsPagePath: string) => {
    setIsSettingsOpenedFromNavigationMenu(true);
    navigate(settingsPagePath);
  };

  const openSettingsWithSettingsNavigation = (settingsPagePath: string) => {
    openSettingsMenu();
    setIsSettingsOpenedFromNavigationMenu(false);
    navigate(settingsPagePath);
  };

  return {
    openSettingsPageFromNavigationMenu,
    openSettingsWithSettingsNavigation,
  };
};
