import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionCompilationResult } from '@/types/ExpressionCompilationResult';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { compileExpressionNode } from '@/utils/expression/compileExpressionNode';
import { createValidationRuleExpressionNodeEvaluator } from '@/utils/validation-rule/createValidationRuleExpressionNodeEvaluator';

// The tree counterpart of compileValidationRuleExpression, with the same checks in the same order
export const compileValidationRuleExpressionNode = ({
  node,
  fields,
  variableRootNames,
  shouldAllowPreviousRelationId,
  shouldAllowInternalFunctions,
}: {
  node: ExpressionNode;
  fields: ExpressionFieldDescriptor[];
  variableRootNames?: string[];
  shouldAllowPreviousRelationId?: boolean;
  shouldAllowInternalFunctions?: boolean;
}): ExpressionCompilationResult => {
  const compilation = compileExpressionNode({
    node,
    fields,
    variableRootNames,
    shouldAllowPreviousRelationId,
    shouldAllowInternalFunctions,
  });

  if (!compilation.isValid) {
    return compilation;
  }

  const emptyRecordEvaluation = createValidationRuleExpressionNodeEvaluator({
    node,
    fields,
    variableRootNames,
  })({ now: new Date().toISOString() });

  if (emptyRecordEvaluation.status === 'errored') {
    return {
      isValid: false,
      errorMessage: emptyRecordEvaluation.errorMessage,
      errorCode: emptyRecordEvaluation.errorCode,
    };
  }

  return compilation;
};
