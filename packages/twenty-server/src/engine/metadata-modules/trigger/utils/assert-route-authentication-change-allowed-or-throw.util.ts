import { type TriggerSettings } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import {
  TriggerException,
  TriggerExceptionCode,
} from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type TriggerCaller } from 'src/engine/metadata-modules/trigger/types/trigger-caller.type';
import { canDecideRouteAuthentication } from 'src/engine/metadata-modules/trigger/utils/can-decide-route-authentication.util';

const isAuthRequiredBy = (
  settings: TriggerSettings | undefined,
): boolean | undefined =>
  isDefined(settings) && 'isAuthRequired' in settings
    ? settings.isAuthRequired
    : undefined;

export const assertRouteAuthenticationChangeAllowedOrThrow = ({
  settings,
  storedSettings,
  caller: { authContext },
}: {
  settings: TriggerSettings;
  storedSettings?: TriggerSettings;
  caller: Pick<TriggerCaller, 'authContext'>;
}): void => {
  const isAuthRequired = isAuthRequiredBy(settings);

  if (
    !isDefined(isAuthRequired) ||
    isAuthRequired === (isAuthRequiredBy(storedSettings) ?? true) ||
    canDecideRouteAuthentication(authContext)
  ) {
    return;
  }

  throw new TriggerException({
    message:
      'Only a person or an API key can change whether a route requires authentication: keep isAuthRequired as it is on an existing route, and true on a new one',
    code: TriggerExceptionCode.ROUTE_AUTHENTICATION_CHANGE_NOT_ALLOWED,
  });
};
