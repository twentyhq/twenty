/* @license Enterprise */

import { HttpStatus } from '@nestjs/common';

import {
  BaseGraphQLError,
  ErrorCode,
} from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { type RecordValidationRuleException } from 'src/engine/metadata-modules/validation-rule/exceptions/record-validation-rule.exception';

export const recordValidationRuleGraphqlApiExceptionHandler = (
  error: RecordValidationRuleException,
): never => {
  const errorCode =
    error.statusCode === HttpStatus.BAD_REQUEST
      ? ErrorCode.BAD_USER_INPUT
      : ErrorCode.INTERNAL_SERVER_ERROR;

  throw new BaseGraphQLError(error.message, errorCode, {
    subCode: error.code,
    userFriendlyMessage: error.userFriendlyMessage,
    validationRuleViolations: error.violations,
  });
};
