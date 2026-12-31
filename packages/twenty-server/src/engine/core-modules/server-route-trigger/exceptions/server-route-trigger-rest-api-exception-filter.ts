import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
} from '@nestjs/common';

import type { Response } from 'express';
import { assertUnreachable } from 'twenty-shared/utils';

import { HttpExceptionHandlerService } from 'src/engine/core-modules/exception-handler/http-exception-handler.service';
import {
  ServerRouteTriggerException,
  ServerRouteTriggerExceptionCode,
} from 'src/engine/core-modules/server-route-trigger/exceptions/server-route-trigger.exception';

@Catch(ServerRouteTriggerException)
export class ServerRouteTriggerRestApiExceptionFilter implements ExceptionFilter {
  constructor(
    private readonly httpExceptionHandlerService: HttpExceptionHandlerService,
  ) {}

  catch(exception: ServerRouteTriggerException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    switch (exception.code) {
      case ServerRouteTriggerExceptionCode.LOGIC_FUNCTION_NOT_FOUND:
        return this.httpExceptionHandlerService.handleError(
          exception,
          response,
          404,
        );
      case ServerRouteTriggerExceptionCode.LOGIC_FUNCTION_DISABLED:
        return this.httpExceptionHandlerService.handleError(
          exception,
          response,
          403,
          undefined,
          undefined,
          { shouldBeCapturedBySentry: false },
        );
      case ServerRouteTriggerExceptionCode.RATE_LIMIT_EXCEEDED:
        return this.httpExceptionHandlerService.handleError(
          exception,
          response,
          429,
          undefined,
          undefined,
          { shouldBeCapturedBySentry: false },
        );
      case ServerRouteTriggerExceptionCode.SERVER_ROUTE_USER_UNCAUGHT_ERROR:
        return this.httpExceptionHandlerService.handleError(
          exception,
          response,
          500,
          undefined,
          undefined,
          { shouldBeCapturedBySentry: false },
        );
      case ServerRouteTriggerExceptionCode.SERVER_ROUTE_PLATFORM_ERROR:
        return this.httpExceptionHandlerService.handleError(
          exception,
          response,
          500,
        );
      case ServerRouteTriggerExceptionCode.RESOLVER_INVALID_RESULT:
        return this.httpExceptionHandlerService.handleError(
          exception,
          response,
          502,
          undefined,
          undefined,
          { shouldBeCapturedBySentry: false },
        );
      case ServerRouteTriggerExceptionCode.RESOLVER_REQUIRES_AUTHENTICATION:
        return this.httpExceptionHandlerService.handleError(
          exception,
          response,
          403,
          undefined,
          undefined,
          { shouldBeCapturedBySentry: false },
        );
      case ServerRouteTriggerExceptionCode.METHOD_NOT_ALLOWED:
        return this.httpExceptionHandlerService.handleError(
          exception,
          response,
          405,
          undefined,
          undefined,
          { shouldBeCapturedBySentry: false },
        );
      case ServerRouteTriggerExceptionCode.AMBIGUOUS_SERVER_ROUTE:
        return this.httpExceptionHandlerService.handleError(
          exception,
          response,
          409,
        );
      default:
        return assertUnreachable(exception.code);
    }
  }
}
