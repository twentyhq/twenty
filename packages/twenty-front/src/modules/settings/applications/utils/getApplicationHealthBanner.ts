import { isNonEmptyString } from '@sniptt/guards';
import { SettingsPath } from 'twenty-shared/types';
import {
  getSettingsPath,
  isDefined,
  isSafeInternalPath,
} from 'twenty-shared/utils';
import { type ApplicationHealthCheckResultFieldsFragment } from '~/generated-metadata/graphql';

const APP_PREFERENCES_PATH = getSettingsPath(SettingsPath.AppPreferences);

const isAppPreferencesPath = (path: string) => {
  const pathname = path.split(/[?#]/)[0];

  return (
    pathname === APP_PREFERENCES_PATH ||
    pathname.startsWith(`${APP_PREFERENCES_PATH}/`)
  );
};

type ApplicationHealthBanner = {
  status: ApplicationHealthCheckResultFieldsFragment['status'];
  title: string;
  description?: string;
  action?: { label: string; to: string };
};

export const getApplicationHealthBanner = ({
  healthCheckResult,
  fallbackLocation,
  canAccessAppPreferences,
}: {
  healthCheckResult?: ApplicationHealthCheckResultFieldsFragment | null;
  fallbackLocation?: string;
  canAccessAppPreferences: boolean;
}): ApplicationHealthBanner | undefined => {
  if (!isDefined(healthCheckResult)) {
    return undefined;
  }

  const { status, title, description, action } = healthCheckResult;

  if (!isNonEmptyString(title)) {
    return undefined;
  }

  const banner = {
    status,
    title,
    ...(isNonEmptyString(description) ? { description } : {}),
  };

  if (!isDefined(action)) {
    return banner;
  }

  const to = isNonEmptyString(action.location)
    ? action.location
    : fallbackLocation;

  // An app supplies this string, so anything that could leave the workspace
  // loses its button rather than becoming a redirect to somewhere else.
  if (!isDefined(to) || !isSafeInternalPath(to)) {
    return banner;
  }

  // The route guard would bounce the member to their profile.
  if (
    !canAccessAppPreferences &&
    isNonEmptyString(action.location) &&
    isAppPreferencesPath(action.location)
  ) {
    return banner;
  }

  return { ...banner, action: { label: action.label, to } };
};
