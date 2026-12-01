import { isNonEmptyString } from '@sniptt/guards';
import { isPlainObject, normalizeDomain } from 'twenty-shared/utils';

// %acme.com% also matches notacme.com and acme.com.br, so the parsed host must be the domain itself
export const hasWebsiteDomain = ({
  record,
  domain,
}: {
  record: Record<string, unknown>;
  domain: string;
}): boolean => {
  const { domainName } = record;

  if (
    !isPlainObject(domainName) ||
    !('primaryLinkUrl' in domainName) ||
    !isNonEmptyString(domainName.primaryLinkUrl)
  ) {
    return false;
  }

  return normalizeDomain(domainName.primaryLinkUrl) === normalizeDomain(domain);
};
