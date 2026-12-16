import { isNonEmptyString } from '@sniptt/guards';

export const toMessengerName = (
  label: string | undefined,
): string | undefined => {
  const name = label?.trim();

  return isNonEmptyString(name) ? name : undefined;
};
