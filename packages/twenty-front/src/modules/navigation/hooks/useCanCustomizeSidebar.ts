import { useLocation } from 'react-router-dom';
import { useIsMobile } from 'twenty-ui/utilities';

import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useIsLayoutCustomizationAllowedOnCurrentPage } from '@/layout-customization/hooks/useIsLayoutCustomizationAllowedOnCurrentPage';
import { useActiveNavigationDrawerTab } from '@/navigation/hooks/useActiveNavigationDrawerTab';
import { isSidebarCustomizationAllowedOnPage } from '@/navigation/utils/isSidebarCustomizationAllowedOnPage';
export const useCanCustomizeSidebar = () => {
  const isMobile = useIsMobile();
  const { pathname } = useLocation();
  const canUpdateNavigation = useHasPermissionFlag(
    PermissionFlagType.NAVIGATION_UPDATE,
  );
  const isLayoutCustomizationAllowedOnCurrentPage =
    useIsLayoutCustomizationAllowedOnCurrentPage();
  const activeNavigationDrawerTab = useActiveNavigationDrawerTab();

  return (
    !isMobile &&
    canUpdateNavigation &&
    isSidebarCustomizationAllowedOnPage({
      pathname,
      activeNavigationDrawerTab,
      isLayoutCustomizationAllowedOnCurrentPage,
    })
  );
};
