import { HttpStatus } from '@nestjs/common';

import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import { CustomException } from 'src/utils/custom-exception';

type RecordExportExceptionCode =
  | 'INVALID_QUERY'
  | 'MORPH_TARGET_NOT_FOUND'
  | 'FORBIDDEN'
  | 'EXPORT_NOT_FOUND'
  | 'EXPORT_ALREADY_RUNNING'
  | 'DOWNLOAD_ALREADY_STARTED'
  | 'CONNECTION_CLOSED'
  | 'QUEUE_UNAVAILABLE'
  | 'DURATION_LIMIT_EXCEEDED'
  | 'FILE_SIZE_LIMIT_EXCEEDED'
  | 'PAGINATION_FAILED'
  | 'RECORD_COUNT_UNAVAILABLE';

const getRecordExportExceptionStatusCode = (
  code: RecordExportExceptionCode,
): number | undefined => {
  switch (code) {
    case 'INVALID_QUERY':
    case 'MORPH_TARGET_NOT_FOUND':
      return HttpStatus.BAD_REQUEST;
    case 'FORBIDDEN':
      return HttpStatus.FORBIDDEN;
    case 'EXPORT_NOT_FOUND':
      return HttpStatus.NOT_FOUND;
    // The workspace export slot or the download claim is taken, or this export lost its slot
    case 'EXPORT_ALREADY_RUNNING':
    case 'DOWNLOAD_ALREADY_STARTED':
    case 'CONNECTION_CLOSED':
      return HttpStatus.CONFLICT;
    default:
      return undefined;
  }
};

export class RecordExportException extends CustomException<RecordExportExceptionCode> {
  constructor(
    message: string,
    code: RecordExportExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        msg`The export failed. Please try again or export fewer records.`,
      statusCode: getRecordExportExceptionStatusCode(code),
    });
  }
}
