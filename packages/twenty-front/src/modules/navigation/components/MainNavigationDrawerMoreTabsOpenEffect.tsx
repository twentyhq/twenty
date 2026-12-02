import { useEffect } from 'react';

import { NAVIGATION_DRAWER_MORE_TABS_DROPDOWN_ID } from '@/navigation/constants/NavigationDrawerMoreTabsDropdownId';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';

export const MainNavigationDrawerMoreTabsOpenEffect = () => {
  const { openDropdown } = useOpenDropdown();

  useEffect(() => {
    openDropdown({
      dropdownComponentInstanceIdFromProps:
        NAVIGATION_DRAWER_MORE_TABS_DROPDOWN_ID,
    });
  }, [openDropdown]);

  return null;
};
