import { msg } from '@lingui/core/macro';
import { isArray, isString } from '@sniptt/guards';
import { MAX_ALLOWED_OUTBOUND_HOSTS } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, isValidOutboundHostPattern } from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

const isAllowedOutboundHost = (value: unknown): value is string =>
  isString(value) && isValidOutboundHostPattern(value);

export const toAllowedOutboundHostsOrThrow = (
  allowedOutboundHosts: unknown,
): string[] | null => {
  if (!isDefined(allowedOutboundHosts)) {
    return null;
  }

  if (!isArray(allowedOutboundHosts)) {
    throw new ApplicationException(
      doNotTranslate('allowedOutboundHosts must be an array of hostnames'),
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }

  if (allowedOutboundHosts.length > MAX_ALLOWED_OUTBOUND_HOSTS) {
    throw new ApplicationException(
      doNotTranslate('Too many allowed outbound hosts'),
      ApplicationExceptionCode.INVALID_INPUT,
      {
        userFriendlyMessage: msg`An application can declare up to ${MAX_ALLOWED_OUTBOUND_HOSTS} allowed outbound hosts`,
      },
    );
  }

  if (!allowedOutboundHosts.every(isAllowedOutboundHost)) {
    const invalidAllowedOutboundHost = allowedOutboundHosts.find(
      (allowedOutboundHost) => !isAllowedOutboundHost(allowedOutboundHost),
    );

    throw new ApplicationException(
      doNotTranslate(
        `Invalid allowed outbound host: ${String(invalidAllowedOutboundHost)}`,
      ),
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }

  return [...new Set(allowedOutboundHosts)];
};
