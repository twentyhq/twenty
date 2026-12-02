import { AppPath, type SettingsPath } from 'twenty-shared/types';

export const getSettingsRoutePattern = (settingsPath: SettingsPath) =>
  `/${AppPath.Settings}/${settingsPath}`;
