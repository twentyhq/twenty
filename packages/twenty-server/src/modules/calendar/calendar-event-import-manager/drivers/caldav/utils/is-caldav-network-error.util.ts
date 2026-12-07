import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

const CALDAV_NETWORK_ERROR_CODES = new Set([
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

export const isCalDAVNetworkError = (error: unknown): boolean => {
  let currentError = error;

  for (let depth = 0; depth <= MAX_CAUSE_DEPTH; depth++) {
    if (!isDefined(currentError) || typeof currentError !== 'object') {
      return false;
    }

    if (
      'code' in currentError &&
      isString(currentError.code) &&
      CALDAV_NETWORK_ERROR_CODES.has(currentError.code)
    ) {
      return true;
    }

    currentError = 'cause' in currentError ? currentError.cause : undefined;
  }

  return false;
};
