import { isNonEmptyString } from '@sniptt/guards';
import { type StoredExpressionTree } from 'twenty-shared/types';

import { throwInvalidTriggerInput } from 'src/engine/metadata-modules/trigger/utils/throw-invalid-trigger-input.util';
import { type compileValidationRuleTree } from 'src/engine/metadata-modules/validation-rule/utils/compile-validation-rule-tree.util';

export const computeTriggerConditionTreeOrThrow = ({
  condition,
  storedCondition,
  storedConditionTree,
  compile,
}: {
  condition: string | null | undefined;
  storedCondition?: string;
  storedConditionTree?: StoredExpressionTree;
  compile: (expression: string) => ReturnType<typeof compileValidationRuleTree>;
}): StoredExpressionTree | undefined => {
  if (!isNonEmptyString(condition)) {
    return undefined;
  }

  // A stored condition whose field was later deleted must not block unrelated edits
  if (condition === storedCondition) {
    return storedConditionTree;
  }

  const compilation = compile(condition);

  return compilation.isValid
    ? compilation.tree
    : throwInvalidTriggerInput(
        `Condition "${condition}" is invalid: ${compilation.errorMessage}`,
      );
};
