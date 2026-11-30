import { isNonEmptyString, isObject } from '@sniptt/guards';

import { getWebsiteHost } from './getWebsiteHost';

// %acme.com% also matches notacme.com and acme.com.br, so the parsed host must be the domain itself
export const hasWebsiteDomain = (
  record: Record<string, unknown>,
  domain: string,
): boolean => {
  const { domainName } = record;

  if (
    !isObject(domainName) ||
    !('primaryLinkUrl' in domainName) ||
    !isNonEmptyString(domainName.primaryLinkUrl)
  ) {
    return false;
  }

  return getWebsiteHost(domainName.primaryLinkUrl) === domain;
};
