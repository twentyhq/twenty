import { isNonEmptyString } from '@sniptt/guards';

export const toInstagramName = (
  label: string | undefined,
): string | undefined => {
  const name = label?.trim();

  return isNonEmptyString(name) ? name : undefined;
};
