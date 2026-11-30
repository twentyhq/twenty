import { isNonEmptyString, isObject } from '@sniptt/guards';

// The database filters are substring matches, so every result is checked for the exact address
export const hasEmailAddress = (
  record: Record<string, unknown>,
  emailAddress: string,
): boolean => {
  const { emails } = record;

  if (!isObject(emails)) {
    return false;
  }

  const { primaryEmail, additionalEmails } = emails as Record<string, unknown>;
  const addresses = [
    primaryEmail,
    ...(Array.isArray(additionalEmails) ? additionalEmails : []),
  ].filter(isNonEmptyString);
  const expectedAddress = emailAddress.trim().toLowerCase();

  return addresses.some(
    (address) => address.trim().toLowerCase() === expectedAddress,
  );
};
