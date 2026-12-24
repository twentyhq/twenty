import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { type ExhaustedScope } from 'src/engine/core-modules/usage-limit/types/exhausted-scope.type';
import { CustomException } from 'src/utils/custom-exception';

export type RouteTriggerExhaustedRateLimit = Pick<
  ExhaustedScope,
  'limitValue' | 'remaining' | 'retryAfterMs'
>;

export enum RouteTriggerExceptionCode {
  WORKSPACE_NOT_FOUND = 'WORKSPACE_NOT_FOUND',
  WORKSPACE_SUSPENDED = 'WORKSPACE_SUSPENDED',
  ROUTE_NOT_FOUND = 'ROUTE_NOT_FOUND',
  TRIGGER_NOT_FOUND = 'TRIGGER_NOT_FOUND',
  LOGIC_FUNCTION_NOT_FOUND = 'LOGIC_FUNCTION_NOT_FOUND',
  ROUTE_ALREADY_EXIST = 'ROUTE_ALREADY_EXIST',
  ROUTE_PATH_ALREADY_EXIST = 'ROUTE_PATH_ALREADY_EXIST',
  FORBIDDEN_EXCEPTION = 'FORBIDDEN_EXCEPTION',
  ROUTE_TRIGGER_USER_UNCAUGHT_ERROR = 'ROUTE_TRIGGER_USER_UNCAUGHT_ERROR',
  ROUTE_TRIGGER_PLATFORM_ERROR = 'ROUTE_TRIGGER_PLATFORM_ERROR',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  LEGACY_ROUTE_DEPRECATED = 'LEGACY_ROUTE_DEPRECATED',
  LOGIC_FUNCTION_DEPENDENCIES_SIZE_EXCEEDED = 'LOGIC_FUNCTION_DEPENDENCIES_SIZE_EXCEEDED',
}

const getRouteTriggerExceptionUserFriendlyMessage = (
  code: RouteTriggerExceptionCode,
) => {
  switch (code) {
    case RouteTriggerExceptionCode.WORKSPACE_NOT_FOUND:
      return msg`Workspace not found.`;
    case RouteTriggerExceptionCode.WORKSPACE_SUSPENDED:
      return msg`Workspace is suspended.`;
    case RouteTriggerExceptionCode.ROUTE_NOT_FOUND:
      return msg`Route not found.`;
    case RouteTriggerExceptionCode.TRIGGER_NOT_FOUND:
      return msg`Trigger not found.`;
    case RouteTriggerExceptionCode.LOGIC_FUNCTION_NOT_FOUND:
      return msg`Logic function not found.`;
    case RouteTriggerExceptionCode.ROUTE_ALREADY_EXIST:
      return msg`Route already exists.`;
    case RouteTriggerExceptionCode.ROUTE_PATH_ALREADY_EXIST:
      return msg`Route path already exists.`;
    case RouteTriggerExceptionCode.FORBIDDEN_EXCEPTION:
      return msg`You do not have permission to perform this action.`;
    case RouteTriggerExceptionCode.ROUTE_TRIGGER_USER_UNCAUGHT_ERROR:
      return msg`Logic function execution failed.`;
    case RouteTriggerExceptionCode.ROUTE_TRIGGER_PLATFORM_ERROR:
      return msg`An unexpected error occurred while executing the logic function.`;
    case RouteTriggerExceptionCode.RATE_LIMIT_EXCEEDED:
      return msg`Too many requests. Please try again later.`;
    case RouteTriggerExceptionCode.LEGACY_ROUTE_DEPRECATED:
      return msg`This endpoint is no longer available on /s/. Use the dedicated public domain URL instead.`;
    case RouteTriggerExceptionCode.LOGIC_FUNCTION_DEPENDENCIES_SIZE_EXCEEDED:
      return msg`The application's production dependencies are too large to install. Move packages that are not imported by its logic functions (UI libraries, dev tooling) out of "dependencies".`;
    default:
      assertUnreachable(code);
  }
};

export class RouteTriggerException extends CustomException<RouteTriggerExceptionCode> {
  readonly exhaustedRateLimit?: RouteTriggerExhaustedRateLimit;

  constructor(
    message: string,
    code: RouteTriggerExceptionCode,
    {
      userFriendlyMessage,
      exhaustedRateLimit,
    }: {
      userFriendlyMessage?: MessageDescriptor;
      exhaustedRateLimit?: RouteTriggerExhaustedRateLimit;
    } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        getRouteTriggerExceptionUserFriendlyMessage(code),
    });
    this.exhaustedRateLimit = exhaustedRateLimit;
  }
}
