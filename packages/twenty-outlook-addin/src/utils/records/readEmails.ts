import { isNonEmptyString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

export const readEmails = (value: unknown): string[] => {
  if (!isPlainObject(value)) {
    return [];
  }

  const { primaryEmail, additionalEmails } = value;

  return [
    primaryEmail,
    ...(Array.isArray(additionalEmails) ? additionalEmails : []),
  ]
    .filter(isNonEmptyString)
    .map((address) => address.trim())
    .filter(isNonEmptyString);
};
