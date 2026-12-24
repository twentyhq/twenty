import { msg, t } from '@lingui/core/macro';
import {
  HTTP_ROUTE_TRIGGER_RATE_LIMIT_MAX_WINDOW_SECONDS,
  isValidHttpRouteTriggerRateLimit,
} from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';

import { LogicFunctionExceptionCode } from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type UniversalFlatLogicFunction } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-logic-function.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validateLogicFunctionHttpRouteRateLimit = ({
  httpRouteTriggerSettings,
}: Partial<
  Pick<UniversalFlatLogicFunction, 'httpRouteTriggerSettings'>
>): FlatEntityValidationError<LogicFunctionExceptionCode>[] => {
  if (
    !isDefined(httpRouteTriggerSettings?.rateLimit) ||
    isValidHttpRouteTriggerRateLimit(httpRouteTriggerSettings.rateLimit)
  ) {
    return [];
  }

  return [
    {
      code: LogicFunctionExceptionCode.INVALID_LOGIC_FUNCTION_INPUT,
      message: t`Route trigger rateLimit must have an integer limit of at least 1 and an integer windowSeconds between 1 and ${HTTP_ROUTE_TRIGGER_RATE_LIMIT_MAX_WINDOW_SECONDS}`,
      userFriendlyMessage: msg`Route rate limit must be a number of requests of at least 1 over a window of 1 second to 1 hour.`,
    },
  ];
};
