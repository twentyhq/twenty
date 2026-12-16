import { isNumber, isString } from '@sniptt/guards';

const MILLISECONDS_TIMESTAMP_MIN = 1e12;

// Unipile documents ISO 8601 dates, but some providers send epoch seconds or an empty value
export const parseUnipileTimestamp = (value: unknown): number | undefined => {
  const numericValue =
    isNumber(value) || (isString(value) && /^\d+(\.\d+)?$/.test(value.trim()))
      ? Number(value)
      : undefined;
  const timestampMs =
    numericValue === undefined
      ? isString(value)
        ? Date.parse(value)
        : NaN
      : numericValue < MILLISECONDS_TIMESTAMP_MIN
        ? numericValue * 1000
        : numericValue;

  return Number.isFinite(timestampMs) && timestampMs > 0
    ? timestampMs
    : undefined;
};
