import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionNodeEvaluationRules } from '@/expression/types/ExpressionNodeEvaluationRules';
import { CustomError } from '@/utils/errors/CustomError';
import { isDefined } from '@/utils/validation/isDefined';

export const evaluateExpressionNodeWithRules = ({
  node,
  rules,
}: {
  node: ExpressionNode;
  rules: ExpressionNodeEvaluationRules;
}): unknown => {
  const evaluate = (childNode: ExpressionNode) =>
    evaluateExpressionNodeWithRules({ node: childNode, rules });

  switch (node.type) {
    case 'LITERAL':
      return node.value;
    case 'VARIABLE':
      return rules.readVariable(node);
    case 'FIELD':
      return rules.readField(node);
    case 'COMPARISON':
      return rules.compare({
        operator: node.operator,
        left: evaluate(node.left),
        right: evaluate(node.right),
      });
    case 'GROUP':
      return rules.combineGroup({
        logicalOperator: node.logicalOperator,
        children: node.children,
        evaluate,
      });
    case 'NOT':
      return rules.negate(evaluate(node.child));
    case 'FUNCTION_CALL':
      return rules.callFunction({
        functionName: node.functionName,
        functionArguments: node.arguments.map(evaluate),
      });
  }

  const { extended } = rules;

  if (!isDefined(extended)) {
    throw new CustomError(
      `Unsupported node "${node.type}"`,
      'UNSUPPORTED_EXPRESSION_NODE',
    );
  }

  switch (node.type) {
    case 'ARITHMETIC':
      return extended.applyArithmetic({
        operator: node.operator,
        left: evaluate(node.left),
        right: evaluate(node.right),
      });
    case 'CONCATENATION':
      return extended.concatenate({
        left: evaluate(node.left),
        right: evaluate(node.right),
      });
    case 'UNARY':
      return extended.applyUnary({
        operator: node.operator,
        operand: evaluate(node.operand),
      });
    case 'IN':
      return extended.isIn({
        value: evaluate(node.value),
        list: evaluate(node.list),
      });
    case 'LIST':
      return node.items.map(evaluate);
    case 'MEMBER':
      return extended.readMember({
        value: evaluate(node.object),
        property: node.property,
      });
  }
};
