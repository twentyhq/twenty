import { isNonEmptyString } from '@sniptt/guards';
import {
  type FieldMetadataFormulaEvaluation,
  type ValidationRuleCompilationResult,
  type ValidationRuleFieldDescriptor,
} from 'twenty-shared/types';
import { getFormulaEvaluationFromBindings } from 'twenty-shared/utils';

export type FormulaExpressionCompiler = (args: {
  expression: string;
  evaluation?: FieldMetadataFormulaEvaluation;
}) => ValidationRuleCompilationResult;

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
