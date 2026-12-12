/* @license Enterprise */

import { HttpStatus } from '@nestjs/common';

import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { type RecordValidationRuleViolation } from 'src/engine/metadata-modules/validation-rule/types/record-validation-rule-violation.type';
import { CustomException } from 'src/utils/custom-exception';

export enum RecordValidationRuleExceptionCode {
  VALIDATION_RULE_VIOLATION = 'VALIDATION_RULE_VIOLATION',
  VALIDATION_RULE_EVALUATION_FAILED = 'VALIDATION_RULE_EVALUATION_FAILED',
}

const getRecordValidationRuleUserFriendlyMessage = ({
  code,
  message,
}: {
  code: RecordValidationRuleExceptionCode;
  message: string;
}): MessageDescriptor => {
  switch (code) {
    case RecordValidationRuleExceptionCode.VALIDATION_RULE_VIOLATION: {
      return {
        id: 'validation-rule-violation',
        message: '{ruleMessage}',
        values: { ruleMessage: message },
      };
    }
    case RecordValidationRuleExceptionCode.VALIDATION_RULE_EVALUATION_FAILED:
      return msg`A validation rule could not be evaluated. Ask an admin to review it.`;
    default:
      return assertUnreachable(code);
  }
};

const getRecordValidationRuleExceptionStatusCode = (
  code: RecordValidationRuleExceptionCode,
): number => {
  switch (code) {
    case RecordValidationRuleExceptionCode.VALIDATION_RULE_VIOLATION:
      return HttpStatus.BAD_REQUEST;
    case RecordValidationRuleExceptionCode.VALIDATION_RULE_EVALUATION_FAILED:
      return HttpStatus.INTERNAL_SERVER_ERROR;
    default:
      return assertUnreachable(code);
  }
};

export class RecordValidationRuleException extends CustomException<RecordValidationRuleExceptionCode> {
  readonly violations: RecordValidationRuleViolation[];

  constructor(
    message: string,
    code: RecordValidationRuleExceptionCode,
    violations: RecordValidationRuleViolation[],
  ) {
    super(message, code, {
      userFriendlyMessage: getRecordValidationRuleUserFriendlyMessage({
        code,
        message,
      }),
      statusCode: getRecordValidationRuleExceptionStatusCode(code),
    });

    this.violations = violations;
  }
}
