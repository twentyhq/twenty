import { type ExpressionCompilationResult } from '@/types/ExpressionCompilationResult';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { compileExpression } from '@/utils/expression/compileExpression';
import { evaluateValidationRuleExpression } from '@/utils/validation-rule/evaluateValidationRuleExpression';

export const compileValidationRuleExpression = ({
  expression,
  fields,
}: {
  expression: string;
  fields: ExpressionFieldDescriptor[];
}): ExpressionCompilationResult => {
  const compilation = compileExpression({ expression, fields });

  if (!compilation.isValid) {
    return compilation;
  }

  const emptyRecordEvaluation = evaluateValidationRuleExpression({
    expression,
    record: {},
    fields,
    now: new Date().toISOString(),
  });

  if (emptyRecordEvaluation.status === 'errored') {
    return {
      isValid: false,
      errorMessage: emptyRecordEvaluation.errorMessage,
      errorCode: emptyRecordEvaluation.errorCode,
    };
  }

  return compilation;
};
