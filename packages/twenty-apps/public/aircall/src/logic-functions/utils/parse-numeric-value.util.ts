import { isNonEmptyString, isNumber } from '@sniptt/guards';

// Aircall sends some numbers as text, against its own API reference
export const parseNumericValue = (value: unknown): number | null => {
  if (!isNumber(value) && !isNonEmptyString(value)) {
    return null;
  }

  const parsedNumber = Number(value);

  return Number.isFinite(parsedNumber) ? parsedNumber : null;
};
