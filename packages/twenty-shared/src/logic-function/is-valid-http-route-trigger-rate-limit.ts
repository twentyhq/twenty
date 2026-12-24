import { type HttpRouteTriggerRateLimit } from '@/application/logicFunctionManifestType';
import { isPlainObject } from '@/utils';

import { HTTP_ROUTE_TRIGGER_RATE_LIMIT_MAX_WINDOW_SECONDS } from './constants/HttpRouteTriggerRateLimitMaxWindowSeconds';

const isPositiveInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1;

export const isValidHttpRouteTriggerRateLimit = (
  rateLimit: unknown,
): rateLimit is HttpRouteTriggerRateLimit =>
  isPlainObject(rateLimit) &&
  isPositiveInteger(rateLimit.limit) &&
  isPositiveInteger(rateLimit.windowSeconds) &&
  rateLimit.windowSeconds <= HTTP_ROUTE_TRIGGER_RATE_LIMIT_MAX_WINDOW_SECONDS;
