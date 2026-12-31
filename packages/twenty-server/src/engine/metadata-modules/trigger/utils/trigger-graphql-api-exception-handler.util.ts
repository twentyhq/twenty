import { assertUnreachable } from 'twenty-shared/utils';

import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UserInputError,
} from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import {
  type TriggerException,
  TriggerExceptionCode,
} from 'src/engine/metadata-modules/trigger/trigger.exception';

export const triggerGraphqlApiExceptionHandler = (
  exception: TriggerException,
): never => {
  switch (exception.code) {
    case TriggerExceptionCode.TRIGGER_NOT_FOUND:
    case TriggerExceptionCode.TRIGGER_TARGET_NOT_FOUND:
      throw new NotFoundError(exception);
    case TriggerExceptionCode.TRIGGER_ALREADY_EXISTS:
      throw new ConflictError(exception);
    case TriggerExceptionCode.INVALID_TRIGGER_INPUT:
    case TriggerExceptionCode.TRIGGER_MISSING_TARGET:
      throw new UserInputError(exception);
    case TriggerExceptionCode.TRIGGER_TARGET_NOT_ALLOWED:
    case TriggerExceptionCode.ROUTE_AUTHENTICATION_CHANGE_NOT_ALLOWED:
      throw new ForbiddenError(exception);
    default:
      return assertUnreachable(exception.code);
  }
};
