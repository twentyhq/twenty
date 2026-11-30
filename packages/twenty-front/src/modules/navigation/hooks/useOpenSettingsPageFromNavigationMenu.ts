import { useNavigate } from 'react-router-dom';

import { settingsPathOpenedFromNavigationMenuState } from '@/navigation/states/settingsPathOpenedFromNavigationMenuState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

export const useOpenSettingsPageFromNavigationMenu = () => {
  const navigate = useNavigate();
  const setSettingsPathOpenedFromNavigationMenu = useSetAtomState(
    settingsPathOpenedFromNavigationMenuState,
  );

  const openSettingsPageFromNavigationMenu = (settingsPagePath: string) => {
    setSettingsPathOpenedFromNavigationMenu(settingsPagePath);
    navigate(settingsPagePath);
  };

  const openSettingsWithSettingsNavigation = (settingsPagePath: string) => {
    setSettingsPathOpenedFromNavigationMenu(null);
    navigate(settingsPagePath);
  };

  return {
    openSettingsPageFromNavigationMenu,
    openSettingsWithSettingsNavigation,
  };
};
