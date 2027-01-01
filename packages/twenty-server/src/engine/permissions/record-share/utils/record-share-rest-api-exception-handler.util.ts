/* @license Enterprise */

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

import { assertUnreachable } from 'twenty-shared/utils';

import {
  type RecordShareException,
  RecordShareExceptionCode,
} from 'src/engine/permissions/record-share/record-share.exception';

export const recordShareRestApiExceptionHandler = (
  error: RecordShareException,
): never => {
  switch (error.code) {
    case RecordShareExceptionCode.INVALID_SHARE_WITH:
      throw new BadRequestException(error.message);
    case RecordShareExceptionCode.SHARING_NOT_ENTITLED:
      throw new ForbiddenException(error.message);
    case RecordShareExceptionCode.TRANSACTION_SCOPE_WORKSPACE_MISMATCH:
      throw new InternalServerErrorException(error.message);
    default: {
      return assertUnreachable(error.code);
    }
  }
};
