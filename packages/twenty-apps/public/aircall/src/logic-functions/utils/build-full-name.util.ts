import { isNonEmptyString } from '@sniptt/guards';

export const buildFullName = (nameParts: unknown[]): string | null => {
  const fullName = nameParts.filter(isNonEmptyString).join(' ').trim();

  return isNonEmptyString(fullName) ? fullName : null;
};
