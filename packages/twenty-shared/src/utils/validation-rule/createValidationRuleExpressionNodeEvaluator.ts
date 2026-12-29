import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { type ValidationRuleEvaluationResult } from '@/types/ValidationRuleEvaluationResult';
import { createExpressionNodeEvaluator } from '@/utils/expression/createExpressionNodeEvaluator';
import { toValidationRuleEvaluationResult } from '@/utils/validation-rule/toValidationRuleEvaluationResult';

type ValidationRuleExpressionNodeEvaluator = (params: {
  record?: Record<string, unknown>;
  previousRecord?: Record<string, unknown>;
  now: string;
  variables?: Record<string, unknown>;
}) => ValidationRuleEvaluationResult;

export const createValidationRuleExpressionNodeEvaluator = ({
  node,
  fields,
  variableRootNames,
}: {
  node: ExpressionNode;
  fields: ExpressionFieldDescriptor[];
  variableRootNames?: string[];
}): ValidationRuleExpressionNodeEvaluator => {
  const evaluateExpressionNode = createExpressionNodeEvaluator({
    node,
    fields,
    variableRootNames,
  });

  return (params) =>
    toValidationRuleEvaluationResult(evaluateExpressionNode(params));
};
