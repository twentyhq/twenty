import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
} from '@nestjs/common';

import { type Response } from 'express';

import { HttpExceptionHandlerService } from 'src/engine/core-modules/exception-handler/http-exception-handler.service';
import { RecordExportException } from 'src/engine/core-modules/record-export/record-export.exception';

@Catch(RecordExportException)
export class RecordExportRestApiExceptionFilter implements ExceptionFilter {
  constructor(
    private readonly httpExceptionHandlerService: HttpExceptionHandlerService,
  ) {}

  catch(exception: RecordExportException, host: ArgumentsHost) {
    return this.httpExceptionHandlerService.handleError(
      exception,
      host.switchToHttp().getResponse<Response>(),
      exception.statusCode ?? 500,
    );
  }
}
