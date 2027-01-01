import { isArray, isObject } from '@sniptt/guards';

type JsonRecord = Record<string, unknown>;

export const isJsonRecord = (value: unknown): value is JsonRecord =>
  isObject(value) && !isArray(value);
