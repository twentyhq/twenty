import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type ConditionalEvaluationValidationResult } from 'twenty-shared/conditional-evaluation';
import { assertUnreachable } from 'twenty-shared/utils';

export const getConditionalAvailabilityUserFriendlyMessage = (
  failedValidationResult: Extract<
    ConditionalEvaluationValidationResult,
    { isValid: false }
  >,
): MessageDescriptor => {
  switch (failedValidationResult.errorCode) {
    case 'RULE_TOO_LARGE':
      return msg`Visibility restriction has too many conditions`;
    case 'UNKNOWN_NAME': {
      const { name } = failedValidationResult.errorParams;

      return msg`"${name}" cannot be used in this visibility restriction`;
    }
    case 'INVALID_NODE':
      return msg`Visibility restriction cannot be read`;
    default:
      return assertUnreachable(failedValidationResult);
  }
};
