import { type SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';

import { type NativePageNavigationMenuItemConfig } from '@/navigation-menu-item/display/native-page/types/NativePageNavigationMenuItemConfig';

export const getSettingsNativePageNavigationMenuItemConfig = ({
  settingsPath,
  ...config
}: Omit<NativePageNavigationMenuItemConfig, 'path' | 'activePathPatterns'> & {
  settingsPath: SettingsPath;
}): NativePageNavigationMenuItemConfig => {
  const path = getSettingsPath(settingsPath);

  return { ...config, path, activePathPatterns: [path, `${path}/*`] };
};
