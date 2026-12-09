import { t } from '@lingui/core/macro';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import {
  compileValidationRuleExpression,
  isNonEmptyString,
} from 'twenty-shared/utils';

import { type ValidationRuleFormError } from '@/validation-rules/types/ValidationRuleFormError';
import { type ValidationRuleFormValues } from '@/validation-rules/types/ValidationRuleFormValues';
import { getValidationRuleErrorMessage } from '@/validation-rules/utils/getValidationRuleErrorMessage';

export const getValidationRuleFormErrors = ({
  values,
  fields,
}: {
  values: Pick<ValidationRuleFormValues, 'name' | 'message' | 'expression'>;
  fields: ExpressionFieldDescriptor[];
}): ValidationRuleFormError[] => {
  const compilationResult = compileValidationRuleExpression({
    expression: values.expression,
    fields,
  });

  const errors: ValidationRuleFormError[] = [];

  if (!isNonEmptyString(values.name.trim())) {
    errors.push({ field: 'name', message: t`Name is required` });
  }

  if (!isNonEmptyString(values.message.trim())) {
    errors.push({ field: 'message', message: t`Message is required` });
  }

  if (!compilationResult.isValid) {
    errors.push({
      field: 'expression',
      message: getValidationRuleErrorMessage(compilationResult),
    });
  }

  return errors;
};
