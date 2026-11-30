import { isNonEmptyString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

// The database filters are substring matches, so every result is checked for the exact address
export const hasEmailAddress = ({
  record,
  emailAddress,
}: {
  record: Record<string, unknown>;
  emailAddress: string;
}): boolean => {
  const { emails } = record;

  if (!isPlainObject(emails)) {
    return false;
  }

  const { primaryEmail, additionalEmails } = emails;
  const addresses = [
    primaryEmail,
    ...(Array.isArray(additionalEmails) ? additionalEmails : []),
  ].filter(isNonEmptyString);
  const expectedAddress = emailAddress.trim().toLowerCase();

  return addresses.some(
    (address) => address.trim().toLowerCase() === expectedAddress,
  );
};
