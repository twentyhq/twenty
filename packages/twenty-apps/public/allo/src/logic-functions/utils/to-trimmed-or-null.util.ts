import { isNonEmptyString } from '@sniptt/guards';

export const toTrimmedOrNull = (
  value: string | null | undefined,
): string | null => {
  const trimmed = value?.trim();

  return isNonEmptyString(trimmed) ? trimmed : null;
};
