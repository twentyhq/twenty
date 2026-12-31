import { msg, t } from '@lingui/core/macro';
import { isBoolean, isString } from '@sniptt/guards';
import { match } from 'path-to-regexp';
import { type UniversalTriggerSettings } from 'twenty-shared/application';
import { HTTPMethod } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { isCredentialRequestHeaderName } from 'src/engine/metadata-modules/logic-function/utils/is-credential-request-header-name.util';
import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

const ROUTE_HTTP_METHODS: string[] = Object.values(HTTPMethod);

const isMatchableRoutePath = (path: unknown): boolean => {
  if (!isString(path) || !path.startsWith('/')) {
    return false;
  }

  try {
    match(path);

    return true;
  } catch {
    return false;
  }
};

export const validateFlatTriggerRouteSettings = ({
  universalSettings: {
    path,
    httpMethods,
    isAuthRequired,
    forwardedRequestHeaders,
  },
  identityAssertionHeaderName,
}: {
  universalSettings: UniversalTriggerSettings<'ROUTE'>;
  identityAssertionHeaderName: string | undefined;
}): FlatEntityValidationError<TriggerExceptionCode>[] => {
  const errors: FlatEntityValidationError<TriggerExceptionCode>[] = [];

  if (isDefined(path) && !isMatchableRoutePath(path)) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Route trigger path must be a route pattern starting with "/", such as "/orders/:id"`,
      userFriendlyMessage: msg`Route triggers need a path starting with "/", such as "/orders/:id"`,
      value: path,
    });
  }

  if (
    !isNonEmptyArray(httpMethods) ||
    !httpMethods.every((httpMethod) => ROUTE_HTTP_METHODS.includes(httpMethod))
  ) {
    const supportedHttpMethods = ROUTE_HTTP_METHODS.join(', ');

    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Route trigger httpMethods must list at least one of: ${supportedHttpMethods}`,
      userFriendlyMessage: msg`Route triggers need at least one supported HTTP method`,
      value: httpMethods,
    });
  }

  if (!isBoolean(isAuthRequired)) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Route trigger isAuthRequired must be true or false`,
      userFriendlyMessage: msg`Route triggers must say whether they require authentication`,
    });
  }

  if (!isDefined(forwardedRequestHeaders)) {
    return errors;
  }

  if (
    !Array.isArray(forwardedRequestHeaders) ||
    !forwardedRequestHeaders.every(isString)
  ) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Route trigger forwardedRequestHeaders must be an array of strings`,
      userFriendlyMessage: msg`Forwarded request headers must be a list of header names`,
    });

    return errors;
  }

  const credentialHeaderNames = forwardedRequestHeaders.filter((headerName) =>
    isCredentialRequestHeaderName({ headerName, identityAssertionHeaderName }),
  );

  if (isNonEmptyArray(credentialHeaderNames)) {
    const headerNames = credentialHeaderNames.join(', ');

    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Route trigger forwardedRequestHeaders cannot include credential headers: ${headerNames}`,
      userFriendlyMessage: msg`Route triggers cannot forward credential headers`,
      value: credentialHeaderNames,
    });
  }

  return errors;
};
