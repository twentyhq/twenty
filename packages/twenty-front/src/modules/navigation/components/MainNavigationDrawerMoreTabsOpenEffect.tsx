import { useEffect } from 'react';

import { NAVIGATION_DRAWER_MORE_TABS_DROPDOWN_ID } from '@/navigation/constants/NavigationDrawerMoreTabsDropdownId';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';

type MainNavigationDrawerMoreTabsOpenEffectProps = {
  onOpen: () => void;
};

export const MainNavigationDrawerMoreTabsOpenEffect = ({
  onOpen,
}: MainNavigationDrawerMoreTabsOpenEffectProps) => {
  const { openDropdown } = useOpenDropdown();

  useEffect(() => {
    onOpen();
    openDropdown({
      dropdownComponentInstanceIdFromProps:
        NAVIGATION_DRAWER_MORE_TABS_DROPDOWN_ID,
    });
  }, [onOpen, openDropdown]);

  return null;
};
