import { currentNavigationMenuItemFolderIdFamilyState } from '@/navigation-menu-item/common/states/currentNavigationMenuItemFolderIdFamilyState';
import { getNavigationMenuTabFolderKey } from '@/navigation-menu-item/common/utils/getNavigationMenuTabFolderKey';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useActiveNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab';

export const useCurrentNavigationMenuItemFolderId = () => {
  const currentNavigationMenuTabId = useActiveNavigationMenuTab()?.id ?? null;

  return useAtomFamilyState(
    currentNavigationMenuItemFolderIdFamilyState,
    getNavigationMenuTabFolderKey(currentNavigationMenuTabId),
  );
};
