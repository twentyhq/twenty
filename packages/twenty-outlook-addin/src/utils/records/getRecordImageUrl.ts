import { isNonEmptyString } from '@sniptt/guards';
import { getLogoUrlFromDomainName, isPlainObject } from 'twenty-shared/utils';

// Records with a website show its logo, as companies do in Twenty; others show initials
export const getRecordImageUrl = (
  record: Record<string, unknown>,
): string | null => {
  const { domainName } = record;

  if (
    !isPlainObject(domainName) ||
    !('primaryLinkUrl' in domainName) ||
    !isNonEmptyString(domainName.primaryLinkUrl)
  ) {
    return null;
  }

  return getLogoUrlFromDomainName(domainName.primaryLinkUrl) ?? null;
};
