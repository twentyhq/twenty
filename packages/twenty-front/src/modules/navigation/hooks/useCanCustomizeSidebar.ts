import { useLocation } from 'react-router-dom';
import { useIsMobile } from 'twenty-ui/utilities';

import { useCanCustomizeLayout } from '@/layout-customization/hooks/useCanCustomizeLayout';
import { useIsLayoutCustomizationAllowedOnCurrentPage } from '@/layout-customization/hooks/useIsLayoutCustomizationAllowedOnCurrentPage';
import { useActiveNavigationDrawerTab } from '@/navigation/hooks/useActiveNavigationDrawerTab';
import { isSidebarCustomizationAllowedOnPage } from '@/navigation/utils/isSidebarCustomizationAllowedOnPage';
export const useCanCustomizeSidebar = () => {
  const isMobile = useIsMobile();
  const { pathname } = useLocation();
  const canCustomizeLayout = useCanCustomizeLayout();
  const isLayoutCustomizationAllowedOnCurrentPage =
    useIsLayoutCustomizationAllowedOnCurrentPage();
  const activeNavigationDrawerTab = useActiveNavigationDrawerTab();

  return (
    !isMobile &&
    canCustomizeLayout &&
    isSidebarCustomizationAllowedOnPage({
      pathname,
      activeNavigationDrawerTab,
      isLayoutCustomizationAllowedOnCurrentPage,
    })
  );
};
