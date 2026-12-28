import { type ExpressionCompilationResult } from '@/types/ExpressionCompilationResult';
import { compileExpression } from '@/utils/expression/compileExpression';
import { evaluateValidationRuleExpression } from '@/utils/validation-rule/evaluateValidationRuleExpression';

export const compileValidationRuleExpression = ({
  expression,
  fields,
  variableRootNames,
  shouldAllowPreviousRelationId,
  shouldAllowInternalFunctions,
}: Pick<
  Parameters<typeof compileExpression>[0],
  | 'expression'
  | 'fields'
  | 'variableRootNames'
  | 'shouldAllowPreviousRelationId'
  | 'shouldAllowInternalFunctions'
>): ExpressionCompilationResult => {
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
