import { type ExpressionCompilationResult } from '@/types/ExpressionCompilationResult';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { compileExpression } from '@/utils/expression/compileExpression';
import { evaluateValidationRuleExpression } from '@/utils/validation-rule/evaluateValidationRuleExpression';

export const compileValidationRuleExpression = ({
  expression,
  fields,
  variableRootNames,
  shouldAllowPreviousRelationId,
  shouldAllowInternalFunctions,
}: {
  expression: string;
  fields: ExpressionFieldDescriptor[];
  variableRootNames?: string[];
  shouldAllowPreviousRelationId?: boolean;
  shouldAllowInternalFunctions?: boolean;
}): ExpressionCompilationResult => {
  const compilation = compileExpression({
    expression,
    fields,
    variableRootNames,
    shouldAllowPreviousRelationId,
    shouldAllowInternalFunctions,
  });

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
