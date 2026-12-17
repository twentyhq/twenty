import { isBoolean, isNumber } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

// A workflow variable can resolve a header to a number, a boolean or nothing; axios sent the first two as strings and skipped empty ones.
export const normalizeHttpRequestHeaderValues = (headers: unknown): unknown => {
  if (!isPlainObject(headers)) {
    return headers;
  }

  return Object.fromEntries(
    Object.entries(headers)
      .filter(([, value]) => isDefined(value))
      .map(([name, value]) => [
        name,
        isNumber(value) || isBoolean(value) ? String(value) : value,
      ]),
  );
};
