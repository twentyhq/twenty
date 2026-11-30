import { isNonEmptyString } from '@sniptt/guards';
import { i18n } from '../shared/i18n';

const LOOPBACK_HOSTNAMES = ['localhost', '127.0.0.1'];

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

  const isLoopback = LOOPBACK_HOSTNAMES.includes(url.hostname);

  if (
    (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLoopback)) ||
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
