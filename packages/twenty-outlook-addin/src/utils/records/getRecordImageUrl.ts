import { isNonEmptyString, isObject } from '@sniptt/guards';
import { getLogoUrlFromDomainName } from 'twenty-shared/utils';

// Records with a website show its logo, as companies do in Twenty; others show initials
export const getRecordImageUrl = (
  record: Record<string, unknown>,
): string | null => {
  const { domainName } = record;

  if (
    !isObject(domainName) ||
    !('primaryLinkUrl' in domainName) ||
    !isNonEmptyString(domainName.primaryLinkUrl)
  ) {
    return null;
  }

  return getLogoUrlFromDomainName(domainName.primaryLinkUrl) ?? null;
};
