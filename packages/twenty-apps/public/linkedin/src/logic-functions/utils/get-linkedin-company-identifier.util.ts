import { isNonEmptyString, isString } from '@sniptt/guards';

const LINKEDIN_COMPANY_IDENTIFIER_PATTERN =
  /linkedin\.com\/company\/([^/?#]+)/i;

export const getLinkedinCompanyIdentifier = (
  companyProfileUrl: unknown,
): string | null => {
  const value = isString(companyProfileUrl) ? companyProfileUrl.trim() : '';

  if (!value.includes('/')) {
    return isNonEmptyString(value) ? value : null;
  }

  const identifier = LINKEDIN_COMPANY_IDENTIFIER_PATTERN.exec(value)?.[1];

  if (!isNonEmptyString(identifier)) {
    return null;
  }

  try {
    return decodeURIComponent(identifier);
  } catch {
    return identifier;
  }
};
