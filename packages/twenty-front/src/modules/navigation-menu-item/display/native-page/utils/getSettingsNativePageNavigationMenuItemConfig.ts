import { getSettingsPath } from 'twenty-shared/utils';

import { type NativePageNavigationMenuItemConfig } from '@/navigation-menu-item/display/native-page/types/NativePageNavigationMenuItemConfig';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const getSettingsNativePageNavigationMenuItemConfig = ({
  label,
  Icon,
  path: settingsPath,
  requiredPermissionFlag,
}: SettingsPageDefinition): NativePageNavigationMenuItemConfig => {
  const path = getSettingsPath(settingsPath);

  return {
    label,
    Icon,
    path,
    activePathPatterns: [path, `${path}/*`],
    requiredPermissionFlag,
  };
};
