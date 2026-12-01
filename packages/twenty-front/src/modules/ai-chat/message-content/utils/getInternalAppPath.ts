import {
  getUrlSafely,
  isDefined,
  isSafeInternalPath,
} from 'twenty-shared/utils';

export const getInternalAppPath = (
  href: string | undefined,
  appOrigin: string,
): string | undefined => {
  if (!isDefined(href)) {
    return undefined;
  }

  if (isSafeInternalPath(href)) {
    return href.startsWith('/') ? href : undefined;
  }

  const url = getUrlSafely(href);

  if (!isDefined(url) || url.origin !== appOrigin) {
    return undefined;
  }

  return `${url.pathname}${url.search}`;
};
