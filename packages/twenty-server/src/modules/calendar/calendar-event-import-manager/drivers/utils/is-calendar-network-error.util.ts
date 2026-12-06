import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

const NETWORK_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ECONNABORTED',
  'ETIMEDOUT',
  'ENETUNREACH',
  'EHOSTUNREACH',
  'ENOTFOUND',
  'EAI_AGAIN',
  'EPIPE',
  'ERR_CANCELED',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_BODY_TIMEOUT',
  'UND_ERR_SOCKET',
]);

const MAX_CAUSE_DEPTH = 5;

export const isCalendarNetworkError = (error: unknown, depth = 0): boolean => {
  if (
    !isDefined(error) ||
    typeof error !== 'object' ||
    depth > MAX_CAUSE_DEPTH
  ) {
    return false;
  }

  const { code, cause } = error as { code?: unknown; cause?: unknown };

  if (isString(code) && NETWORK_ERROR_CODES.has(code)) {
    return true;
  }

  return isCalendarNetworkError(cause, depth + 1);
};
