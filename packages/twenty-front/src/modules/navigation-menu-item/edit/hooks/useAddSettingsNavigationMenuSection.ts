import { NavigationMenuItemType } from 'twenty-shared/types';

import { SETTINGS_SECTION_DEFAULT_NATIVE_PAGE_KEYS } from '@/navigation-menu-item/common/constants/SettingsSectionDefaultNativePageKeys';
import { hasNativePagePermission } from '@/navigation-menu-item/display/native-page/utils/hasNativePagePermission';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useAddSettingsNavigationMenuSection = () => {
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);
  const { createItem, updateItem } =
    useNavigationMenuItemEditController('workspace');

  const addSettingsNavigationMenuSection = (containerId: string | null) => {
    const sectionId = createItem(
      { type: NavigationMenuItemType.SECTION, builtInSectionKey: 'settings' },
      { targetFolderId: containerId },
    );

    SETTINGS_SECTION_DEFAULT_NATIVE_PAGE_KEYS.filter((nativePageKey) =>
      hasNativePagePermission({ item: { nativePageKey }, permissionFlagMap }),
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
