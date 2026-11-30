import { useStore } from 'jotai';
import { NavigationMenuItemType } from 'twenty-shared/types';

import { getAvailableSettingsSectionDefaultNativePageKeys } from '@/navigation-menu-item/common/utils/getAvailableSettingsSectionDefaultNativePageKeys';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';

export const useAddSettingsNavigationMenuSection = () => {
  const store = useStore();
  const { createItem, updateItem } =
    useNavigationMenuItemEditController('workspace');

  const addSettingsNavigationMenuSection = (containerId: string | null) => {
    const sectionId = createItem(
      { type: NavigationMenuItemType.SECTION, builtInSectionKey: 'settings' },
      { targetFolderId: containerId },
    );

    getAvailableSettingsSectionDefaultNativePageKeys(
      store.get(permissionFlagMapSelector.atom),
    ).forEach((nativePageKey, index) => {
      const itemId = createItem(
        { type: NavigationMenuItemType.NATIVE_PAGE, nativePageKey },
        { targetFolderId: sectionId },
      );
      void updateItem(itemId, { position: index + 1 });
    });
  };

  return { addSettingsNavigationMenuSection };
};
