import { isBoolean, isString } from '@sniptt/guards';
import { type RouteTriggerManifestSettings } from 'twenty-shared/application';
import { HTTPMethod } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray, isPlainObject } from 'twenty-shared/utils';

import { type LooseEnumValues } from '@/sdk/define/common/types/loose-enum-values.type';

const HTTP_METHODS = Object.values(HTTPMethod);

export const getRouteTriggerSettingsErrors = ({
  settings,
  subject,
}: {
  settings: LooseEnumValues<RouteTriggerManifestSettings>;
  subject: string;
}): string[] => {
  if (!isPlainObject(settings)) {
    return [`${subject} must have settings`];
  }

  const { path, httpMethods, isAuthRequired, forwardedRequestHeaders } =
    settings;
  const errors: string[] = [];

  if (!isString(path) || !path.startsWith('/')) {
    errors.push(`${subject} path must start with '/'`);
  }

  if (
    !isNonEmptyArray(httpMethods) ||
    !httpMethods.every((httpMethod) =>
      HTTP_METHODS.some((knownHttpMethod) => knownHttpMethod === httpMethod),
    )
  ) {
    errors.push(
      `${subject} httpMethods must list at least one of: ${HTTP_METHODS.join(', ')}`,
    );
  }

  // Declared either way, so a route is never public by omission
  if (!isBoolean(isAuthRequired)) {
    errors.push(`${subject} isAuthRequired must be true or false`);
  }

  if (
    isDefined(forwardedRequestHeaders) &&
    !(
      Array.isArray(forwardedRequestHeaders) &&
      forwardedRequestHeaders.every(isString)
    )
  ) {
    errors.push(`${subject} forwardedRequestHeaders must be a list of names`);
  }

  return errors;
};
