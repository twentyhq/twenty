import { useState } from 'react';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type ValidationRuleFormValues } from '@/validation-rules/types/ValidationRuleFormValues';
import { getValidationRuleFormEdits } from '@/validation-rules/utils/getValidationRuleFormEdits';
import { getValidationRuleFormErrors } from '@/validation-rules/utils/getValidationRuleFormErrors';

export const useValidationRuleFormState = ({
  savedValues,
  fields,
}: {
  savedValues: ValidationRuleFormValues;
  fields: ExpressionFieldDescriptor[];
}) => {
  const [editedValues, setEditedValues] = useState<
    Partial<ValidationRuleFormValues>
  >({});
  const [expressionEditorKey, setExpressionEditorKey] = useState(() => v4());
  const [previousSavedExpression, setPreviousSavedExpression] = useState(
    savedValues.expression,
  );

  const values: ValidationRuleFormValues = {
    ...savedValues,
    ...editedValues,
  };
  const formErrors = getValidationRuleFormErrors({ values, fields });

  if (previousSavedExpression !== savedValues.expression) {
    setPreviousSavedExpression(savedValues.expression);

    if (!isDefined(editedValues.expression)) {
      setExpressionEditorKey(v4());
    }
  }

  const handleChange = (nextValues: ValidationRuleFormValues) =>
    setEditedValues(
      getValidationRuleFormEdits({
        formValues: nextValues,
        serverFormValues: savedValues,
      }),
    );

  const handleSettingsFormAiUpdate = (
    update: Partial<ValidationRuleFormValues>,
  ) => {
    setEditedValues((currentEdits) =>
      getValidationRuleFormEdits({
        formValues: { ...savedValues, ...currentEdits, ...update },
        serverFormValues: savedValues,
      }),
    );

    if (isDefined(update.expression)) {
      setExpressionEditorKey(v4());
    }
  };

  return {
    values,
    formErrors,
    expressionEditorKey,
    handleChange,
    handleSettingsFormAiUpdate,
  };
};
