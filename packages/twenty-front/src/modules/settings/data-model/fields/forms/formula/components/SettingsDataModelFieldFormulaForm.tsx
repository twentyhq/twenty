import { useState } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import {
  FIELD_METADATA_FORMULA_EVALUATIONS,
  EXPRESSION_PREVIOUS_VARIABLE_NAME,
} from 'twenty-shared/constants';
import { Card } from 'twenty-ui/primitives/surfaces';
import { v4 } from 'uuid';
import { z } from 'zod';

import { FORMULA_CURRENT_WORKSPACE_MEMBER_KEYWORD_DEFINITIONS } from '@/settings/data-model/fields/forms/formula/constants/FormulaCurrentWorkspaceMemberKeywordDefinitions';
import { type FormulaExpressionAnalysis } from '@/settings/data-model/fields/forms/formula/hooks/useFormulaExpressionAnalysis';
import { getFormulaFunctionDefinitions } from '@/settings/data-model/fields/forms/formula/utils/getFormulaFunctionDefinitions';
import { ValidationRuleExpressionEditor } from '@/validation-rules/components/ValidationRuleExpressionEditor';
import { VALIDATION_RULE_KEYWORDS } from '@/validation-rules/constants/ValidationRuleKeywords';

export const settingsDataModelFieldFormulaFormSchema = z.object({
  formula: z.string().optional(),
  formulaCurrencyCode: z.string().optional(),
  formulaEvaluation: z.enum(FIELD_METADATA_FORMULA_EVALUATIONS).optional(),
});

const FORMULA_FUNCTION_DEFINITIONS = getFormulaFunctionDefinitions();

const FORMULA_KEYWORD_DEFINITIONS = [
  ...VALIDATION_RULE_KEYWORDS.filter(
    ({ name }) => name !== EXPRESSION_PREVIOUS_VARIABLE_NAME,
  ),
  ...FORMULA_CURRENT_WORKSPACE_MEMBER_KEYWORD_DEFINITIONS,
];

export type SettingsDataModelFieldFormulaFormValues = z.infer<
  typeof settingsDataModelFieldFormulaFormSchema
>;

type SettingsDataModelFieldFormulaFormProps = {
  fields: FormulaExpressionAnalysis['fields'];
  editorFields: FormulaExpressionAnalysis['editorFields'];
  compileExpression: FormulaExpressionAnalysis['compileExpression'];
  name: 'formula' | 'formulaCurrencyCode';
  ariaLabel: string;
};

export const SettingsDataModelFieldFormulaForm = ({
  fields,
  editorFields,
  compileExpression,
  name,
  ariaLabel,
}: SettingsDataModelFieldFormulaFormProps) => {
  const { control } = useFormContext<SettingsDataModelFieldFormulaFormValues>();
  const formExpression = useWatch({ control, name }) ?? '';
  const [editorExpression, setEditorExpression] = useState(formExpression);
  const [editorKey, setEditorKey] = useState(() => v4());

  if (formExpression !== editorExpression) {
    setEditorExpression(formExpression);
    setEditorKey(v4());
  }

  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { onChange, value } }) => (
        <Card.Root fullWidth>
          <ValidationRuleExpressionEditor
            key={editorKey}
            value={value ?? ''}
            fields={fields}
            editorFields={editorFields}
            onChange={(expression) => {
              setEditorExpression(expression);
              onChange(expression);
            }}
            compileExpression={({ expression }) =>
              compileExpression(expression)
            }
            functionDefinitions={FORMULA_FUNCTION_DEFINITIONS}
            keywordDefinitions={FORMULA_KEYWORD_DEFINITIONS}
            shouldShowValidationRuleGuidance={false}
            ariaLabel={ariaLabel}
          />
        </Card.Root>
      )}
    />
  );
};
