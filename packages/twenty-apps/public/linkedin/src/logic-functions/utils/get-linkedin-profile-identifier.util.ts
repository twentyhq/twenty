import { isNonEmptyString } from '@sniptt/guards';

const LINKEDIN_PROFILE_IDENTIFIER_PATTERN = /linkedin\.com\/in\/([^/?#]+)/i;

const decodeIdentifier = (identifier: string): string => {
  try {
    return decodeURIComponent(identifier);
  } catch {
    return identifier;
  }
};

// Keeps the case: a handle built from a Unipile provider id is case-sensitive
export const getLinkedinProfileIdentifier = (url: string): string | null => {
  const identifier = LINKEDIN_PROFILE_IDENTIFIER_PATTERN.exec(url)?.[1];

  return isNonEmptyString(identifier)
    ? decodeIdentifier(identifier).normalize('NFC')
    : null;
};
