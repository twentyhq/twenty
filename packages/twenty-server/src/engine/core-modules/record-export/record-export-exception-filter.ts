import { Catch, type ExceptionFilter } from '@nestjs/common';

import { assertUnreachable } from 'twenty-shared/utils';

import {
  ConflictError,
  ForbiddenError,
  InternalServerError,
  NotFoundError,
  UserInputError,
  ValidationError,
} from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { RecordExportException } from 'src/engine/core-modules/record-export/record-export.exception';

@Catch(RecordExportException)
export class RecordExportExceptionFilter implements ExceptionFilter {
  catch(exception: RecordExportException) {
    switch (exception.code) {
      case 'INVALID_QUERY':
        throw new UserInputError(exception);
      case 'MORPH_TARGET_NOT_FOUND':
        throw new ValidationError(exception.message, {
          subCode: exception.code,
          userFriendlyMessage: exception.userFriendlyMessage,
        });
      case 'FORBIDDEN':
        throw new ForbiddenError(exception);
      case 'EXPORT_NOT_FOUND':
        throw new NotFoundError(exception);
      case 'EXPORT_ALREADY_RUNNING':
      case 'DOWNLOAD_ALREADY_STARTED':
      case 'CONNECTION_CLOSED':
        throw new ConflictError(exception);
      case 'QUEUE_UNAVAILABLE':
      case 'DURATION_LIMIT_EXCEEDED':
      case 'FILE_SIZE_LIMIT_EXCEEDED':
      case 'PAGINATION_FAILED':
      case 'RECORD_COUNT_UNAVAILABLE':
        throw new InternalServerError(exception);
      default:
        assertUnreachable(exception.code);
    }
  }
}
