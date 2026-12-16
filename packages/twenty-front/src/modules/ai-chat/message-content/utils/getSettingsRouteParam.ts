import { matchPath } from 'react-router-dom';
import { type SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';

export const getSettingsRouteParam = ({
  pathname,
  settingsPath,
  paramName,
}: {
  pathname: string;
  settingsPath: SettingsPath;
  paramName: string;
}): string | undefined =>
  matchPath(getSettingsPath(settingsPath), pathname)?.params[paramName];
