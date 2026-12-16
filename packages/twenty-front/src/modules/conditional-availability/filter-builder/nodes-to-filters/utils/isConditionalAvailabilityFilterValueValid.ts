import { type ConditionalAvailabilityFilterVariable } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterVariable';
import { isBoolean, isNonEmptyString, isNumber } from '@sniptt/guards';
import { CONDITIONAL_EVALUATION_DEVICES } from 'twenty-shared/conditional-evaluation';
import { type ExpressionLiteralNode } from 'twenty-shared/expression';
import { assertUnreachable } from 'twenty-shared/utils';

export const isConditionalAvailabilityFilterValueValid = ({
  variable,
  value,
}: {
  variable: ConditionalAvailabilityFilterVariable;
  value: ExpressionLiteralNode['value'];
}): boolean => {
  switch (variable) {
    case 'currentRole':
    case 'currentWorkspaceMember':
      return isNonEmptyString(value);
    case 'currentRecord':
      return isNonEmptyString(value) || isNumber(value) || isBoolean(value);
    case 'device':
      return CONDITIONAL_EVALUATION_DEVICES.some((device) => device === value);
    default:
      return assertUnreachable(variable);
  }
};
