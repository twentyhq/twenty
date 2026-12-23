import { isDate } from '@sniptt/guards';

export const stripEmptyValues = (value: unknown): unknown => {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }

  if (isDate(value)) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.length > 0
      ? value.map((item) => stripEmptyValues(item) ?? item)
      : undefined;
  }

  if (typeof value === 'object') {
    const result: Record<string, unknown> = {};

    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      const stripped = stripEmptyValues(val);

      if (stripped !== undefined) {
        result[key] = stripped;
      }
    }

    return Object.keys(result).length > 0 ? result : undefined;
  }

  return value;
};
