import { isArray, isObject } from '@sniptt/guards';

const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  isObject(value) && !isArray(value);

export const toPlainRecord = (
  value: unknown,
): Record<string, unknown> | undefined =>
  isPlainRecord(value) ? value : undefined;
