import {
  getUrlSafely,
  isDefined,
  isSafeInternalPath,
} from 'twenty-shared/utils';

const APP_URL_PROTOCOLS = ['http:', 'https:'];

export const getInternalAppPath = ({
  href,
  appOrigin,
}: {
  href: string | undefined;
  appOrigin: string;
}): string | undefined => {
  if (!isDefined(href)) {
    return undefined;
  }

  if (isSafeInternalPath(href)) {
    return href.startsWith('/') ? href : undefined;
  }

  const url = getUrlSafely(href);

  if (
    !isDefined(url) ||
    !APP_URL_PROTOCOLS.includes(url.protocol) ||
    url.origin !== appOrigin
  ) {
    return undefined;
  }

  return `${url.pathname}${url.search}${url.hash}`;
};
