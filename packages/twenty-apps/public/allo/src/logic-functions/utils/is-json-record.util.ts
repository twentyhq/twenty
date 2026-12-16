import { isArray, isObject } from '@sniptt/guards';

export type JsonRecord = Record<string, unknown>;

export const isJsonRecord = (value: unknown): value is JsonRecord =>
  isObject(value) && !isArray(value);
