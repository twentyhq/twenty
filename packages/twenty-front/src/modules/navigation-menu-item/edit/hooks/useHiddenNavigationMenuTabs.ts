import { getHiddenNavigationMenuTabs } from '@/navigation-menu-item/common/utils/getHiddenNavigationMenuTabs';
import { useHiddenNavigationMenuItemsInTab } from '@/navigation-menu-item/edit/hooks/useHiddenNavigationMenuItemsInTab';

export const useHiddenNavigationMenuTabs = () =>
  getHiddenNavigationMenuTabs(useHiddenNavigationMenuItemsInTab(null));
