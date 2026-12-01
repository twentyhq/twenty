import { isNonEmptyString } from '@sniptt/guards';
import { i18n } from '../shared/i18n';
import { isAllowedWorkspaceUrl } from './isAllowedWorkspaceUrl';

export const normalizeWorkspaceUrlOrThrow = (value: string): string => {
  const trimmedValue = value.trim();
  const valueWithProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmedValue)
    ? trimmedValue
    : `https://${trimmedValue}`;

  const invalidUrlError = new Error(
    i18n._('Enter your Twenty workspace URL, using HTTPS or localhost.'),
  );

  let url: URL;

  try {
    url = new URL(valueWithProtocol);
  } catch {
    throw invalidUrlError;
  }

  if (
    !isAllowedWorkspaceUrl(url) ||
    isNonEmptyString(url.username) ||
    isNonEmptyString(url.password) ||
    isNonEmptyString(url.search) ||
    isNonEmptyString(url.hash) ||
    url.pathname !== '/'
  ) {
    throw invalidUrlError;
  }

  return url.origin;
};
