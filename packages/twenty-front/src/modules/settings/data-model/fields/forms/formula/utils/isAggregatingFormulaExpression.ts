import { isNonEmptyString } from '@sniptt/guards';
import { type ValidationRuleFieldDescriptor } from 'twenty-shared/types';
import { getFormulaEvaluationFromBindings } from 'twenty-shared/utils';

import { type FormulaExpressionCompiler } from '@/settings/data-model/fields/forms/formula/types/FormulaExpressionCompiler';

export const isAggregatingFormulaExpression = ({
  expression,
  fields,
  compile,
}: {
  expression: string;
  fields: ValidationRuleFieldDescriptor[];
  compile: FormulaExpressionCompiler;
}): boolean => {
  if (!isNonEmptyString(expression)) {
    return false;
  }

  const compilation = compile({ expression });

  return (
    compilation.isValid &&
    getFormulaEvaluationFromBindings({
      bindings: compilation.bindings,
      fields,
    }) === 'STORED'
  );
};
