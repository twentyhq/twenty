import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type UnipileRateLimit } from 'src/unipile/types/unipile-rate-limit.type';

const getNumberHeader = (
  headers: Headers,
  name: string,
): number | undefined => {
  const value = headers.get(name);
  const number = isNonEmptyString(value) ? Number(value) : NaN;

  return Number.isFinite(number) ? number : undefined;
};

export const getUnipileRateLimit = (
  headers: Headers,
): UnipileRateLimit | undefined => {
  const limit = getNumberHeader(headers, 'x-ratelimit-limit');
  const remaining = getNumberHeader(headers, 'x-ratelimit-remaining');
  const resetSeconds = getNumberHeader(headers, 'x-ratelimit-reset');

  if (!isDefined(limit) || !isDefined(remaining) || !isDefined(resetSeconds)) {
    return undefined;
  }

  return { limit, remaining, resetAtMs: Date.now() + resetSeconds * 1000 };
};
