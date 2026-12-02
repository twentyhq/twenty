import { Controller, useFormContext } from 'react-hook-form';
import {
  FIELD_METADATA_FORMULA_EVALUATIONS,
  VALIDATION_RULE_PREVIOUS_VARIABLE_NAME,
} from 'twenty-shared/constants';
import { Card } from 'twenty-ui/primitives/surfaces';
import { z } from 'zod';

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

const FORMULA_KEYWORD_DEFINITIONS = VALIDATION_RULE_KEYWORDS.filter(
  ({ name }) => name !== VALIDATION_RULE_PREVIOUS_VARIABLE_NAME,
);

export type SettingsDataModelFieldFormulaFormValues = z.infer<
  typeof settingsDataModelFieldFormulaFormSchema
>;

type SettingsDataModelFieldFormulaFormProps = {
  fields: FormulaExpressionAnalysis['fields'];
  editorFields: FormulaExpressionAnalysis['editorFields'];
  compileExpression: FormulaExpressionAnalysis['compileExpression'];
  isAggregatingExpression: FormulaExpressionAnalysis['isAggregatingExpression'];
  name: 'formula' | 'formulaCurrencyCode';
  ariaLabel: string;
};

export const SettingsDataModelFieldFormulaForm = ({
  fields,
  editorFields,
  compileExpression,
  isAggregatingExpression,
  name,
  ariaLabel,
}: SettingsDataModelFieldFormulaFormProps) => {
  const { control, setValue } =
    useFormContext<SettingsDataModelFieldFormulaFormValues>();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { onChange, value } }) => (
        <Card.Root fullWidth>
          <ValidationRuleExpressionEditor
            value={value ?? ''}
            fields={fields}
            editorFields={editorFields}
            onChange={(expression) => {
              onChange(expression);

              // An aggregate is always computed in the background, so the form never sends it otherwise
              if (isAggregatingExpression(expression)) {
                setValue('formulaEvaluation', 'STORED', { shouldDirty: true });
              }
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
