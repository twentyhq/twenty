import { OAUTH_REDIRECT_URI_ALLOWED_CUSTOM_SCHEMES } from 'twenty-shared/constants';
import { getUrlSafely, isDefined } from 'twenty-shared/utils';

const ALLOWED_OAUTH_REDIRECT_PROTOCOLS = [
  'http:',
  'https:',
  ...OAUTH_REDIRECT_URI_ALLOWED_CUSTOM_SCHEMES,
];

export const isAllowedOAuthRedirectUrl = (url: string): boolean => {
  const parsedUrl = getUrlSafely(url);

  return (
    isDefined(parsedUrl) &&
    ALLOWED_OAUTH_REDIRECT_PROTOCOLS.includes(parsedUrl.protocol)
  );
};
