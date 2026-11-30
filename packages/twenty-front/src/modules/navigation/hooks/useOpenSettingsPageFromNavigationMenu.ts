import { useNavigate } from 'react-router-dom';

import { isSettingsOpenedFromNavigationMenuState } from '@/navigation/states/isSettingsOpenedFromNavigationMenuState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

export const useOpenSettingsPageFromNavigationMenu = () => {
  const navigate = useNavigate();
  const setIsSettingsOpenedFromNavigationMenu = useSetAtomState(
    isSettingsOpenedFromNavigationMenuState,
  );

  const openSettingsPageFromNavigationMenu = (settingsPagePath: string) => {
    setIsSettingsOpenedFromNavigationMenu(true);
    navigate(settingsPagePath);
  };

  const openSettingsWithSettingsNavigation = (settingsPagePath: string) => {
    setIsSettingsOpenedFromNavigationMenu(false);
    navigate(settingsPagePath);
  };

  return {
    openSettingsPageFromNavigationMenu,
    openSettingsWithSettingsNavigation,
  };
};
