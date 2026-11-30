import { isNonEmptyString } from '@sniptt/guards';
import { type UIMessageChunk } from 'ai';
import { isPlainObject } from 'twenty-shared/utils';

// The subscription types chunks as JSON; each one names its kind, which the stream reader dispatches on
export const isUIMessageChunk = (value: unknown): value is UIMessageChunk =>
  isPlainObject(value) && isNonEmptyString(value.type);
