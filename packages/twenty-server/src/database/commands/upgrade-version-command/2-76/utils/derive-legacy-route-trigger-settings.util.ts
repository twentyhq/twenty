import { isString } from '@sniptt/guards';
import { match } from 'path-to-regexp';
import { type TriggerSettings } from 'twenty-shared/application';
import { HTTPMethod } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

const LEGACY_ROUTE_HTTP_METHODS = [
  HTTPMethod.GET,
  HTTPMethod.POST,
  HTTPMethod.PUT,
  HTTPMethod.PATCH,
  HTTPMethod.DELETE,
];

// A webhook is called at the address of its workflow, which serves both methods to anyone, whatever the trigger states
export const LEGACY_WORKFLOW_WEBHOOK_ROUTE_TRIGGER_SETTINGS: TriggerSettings<'ROUTE'> =
  { httpMethods: [HTTPMethod.GET, HTTPMethod.POST], isAuthRequired: false };

const isArrayOfStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isString);

const isMatchableLegacyRoutePath = (path: string): boolean => {
  try {
    match(path);

    return true;
  } catch {
    return false;
  }
};

// How the engine turns the route of a logic function into the settings of its trigger row, frozen here.
// Undefined for a route no request can match, which gets no row
export const deriveLegacyLogicFunctionRouteTriggerSettings = ({
  path,
  httpMethod,
  isAuthRequired,
  forwardedRequestHeaders,
}: Record<string, unknown>): TriggerSettings<'ROUTE'> | undefined => {
  const routeHttpMethod = LEGACY_ROUTE_HTTP_METHODS.find(
    (supportedHttpMethod) => supportedHttpMethod === httpMethod,
  );

  if (
    !isString(path) ||
    !path.startsWith('/') ||
    !isMatchableLegacyRoutePath(path) ||
    !isDefined(routeHttpMethod)
  ) {
    return undefined;
  }

  if (!isDefined(forwardedRequestHeaders)) {
    return {
      path,
      httpMethods: [routeHttpMethod],
      isAuthRequired: Boolean(isAuthRequired),
    };
  }

  return isArrayOfStrings(forwardedRequestHeaders)
    ? {
        path,
        httpMethods: [routeHttpMethod],
        isAuthRequired: Boolean(isAuthRequired),
        forwardedRequestHeaders,
      }
    : undefined;
};
