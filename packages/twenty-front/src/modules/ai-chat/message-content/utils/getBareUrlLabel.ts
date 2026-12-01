import { getUrlSafely, isDefined } from 'twenty-shared/utils';

const WWW_PREFIX_REGEX = /^www\./;
const TRAILING_SLASHES_REGEX = /\/+$/;

export const getBareUrlLabel = (url: string): string => {
  const parsedUrl = getUrlSafely(url);

  if (!isDefined(parsedUrl)) {
    return url;
  }

  const hostname = parsedUrl.hostname.replace(WWW_PREFIX_REGEX, '');
  const pathname = parsedUrl.pathname.replace(TRAILING_SLASHES_REGEX, '');

  return `${hostname}${pathname}`;
};
