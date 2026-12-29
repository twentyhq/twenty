import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type ComponentProps } from 'react';
import { Card } from 'twenty-ui/primitives/surfaces';

import { InputLabel } from '@/ui/input/components/internal/InputLabel/InputLabel';
import { ValidationRuleExpressionEditor } from '@/validation-rules/components/ValidationRuleExpressionEditor';
import { ValidationRuleExpressionText } from '@/validation-rules/components/ValidationRuleExpressionText';

type TriggerConditionInputProps = {
  condition: string | null;
  onConditionChange: (condition: string | null) => void;
  isReadOnly: boolean;
} & Pick<
  ComponentProps<typeof ValidationRuleExpressionEditor>,
  'fields' | 'editorFields' | 'compileExpression' | 'keywordDefinitions'
>;

export const TriggerConditionInput = ({
  condition,
  onConditionChange,
  isReadOnly,
  fields,
  editorFields,
  compileExpression,
  keywordDefinitions,
}: TriggerConditionInputProps) => {
  const { t } = useLingui();

  if (isReadOnly && !isNonEmptyString(condition)) {
    return null;
  }

  return (
    <div>
      <InputLabel>{t`Condition (Optional)`}</InputLabel>
      {isReadOnly ? (
        <ValidationRuleExpressionText expression={condition ?? ''} />
      ) : (
        <Card.Root fullWidth>
          <ValidationRuleExpressionEditor
            value={condition ?? ''}
            fields={fields}
            editorFields={editorFields}
            onChange={(expression) =>
              onConditionChange(
                isNonEmptyString(expression.trim()) ? expression : null,
              )
            }
            compileExpression={compileExpression}
            keywordDefinitions={keywordDefinitions}
          />
        </Card.Root>
      )}
    </div>
  );
};
