import { isNonEmptyString } from '@sniptt/guards';
import {
  type FieldMetadataFormulaEvaluation,
  type ValidationRuleFieldDescriptor,
} from 'twenty-shared/types';

import { type FormulaExpressionCompiler } from '@/settings/data-model/fields/forms/formula/types/FormulaExpressionCompiler';
import { isAggregatingFormulaExpression } from '@/settings/data-model/fields/forms/formula/utils/isAggregatingFormulaExpression';

export const analyzeFormulaExpressions = ({
  formula,
  formulaCurrencyCode,
  formulaEvaluation,
  fields,
  compile,
}: {
  formula?: string | null;
  formulaCurrencyCode?: string | null;
  formulaEvaluation?: FieldMetadataFormulaEvaluation | null;
  fields: ValidationRuleFieldDescriptor[];
  compile: FormulaExpressionCompiler;
}) => {
  const expressions = [formula, formulaCurrencyCode].filter(isNonEmptyString);
  const isAggregating = expressions.some((expression) =>
    isAggregatingFormulaExpression({ expression, fields, compile }),
  );

  return {
    hasFormula: isNonEmptyString(formula),
    isAggregating,
    isComputableOnSave: expressions.every(
      (expression) => compile({ expression, evaluation: 'WRITE_TIME' }).isValid,
    ),
    evaluation: isAggregating
      ? ('STORED' as const)
      : (formulaEvaluation ?? 'QUERY_TIME'),
  };
};
