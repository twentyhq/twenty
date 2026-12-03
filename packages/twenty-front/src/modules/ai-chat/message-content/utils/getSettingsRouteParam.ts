import { matchPath } from 'react-router-dom';
import { type SettingsPath } from 'twenty-shared/types';

import { getSettingsRoutePattern } from '@/ai-chat/message-content/utils/getSettingsRoutePattern';

export const getSettingsRouteParam = ({
  pathname,
  settingsPath,
  paramName,
}: {
  pathname: string;
  settingsPath: SettingsPath;
  paramName: string;
}): string | undefined =>
  matchPath(getSettingsRoutePattern(settingsPath), pathname)?.params[paramName];
