import { EXPRESSION_SYMBOL_BY_ARITHMETIC_OPERATOR } from '@/expression/constants/ExpressionSymbolByArithmeticOperator';
import { EXPRESSION_SYMBOL_BY_UNARY_OPERATOR } from '@/expression/constants/ExpressionSymbolByUnaryOperator';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { getExpressionNodeChildren } from '@/expression/utils/internal/getExpressionNodeChildren';
import { isDefined } from '@/utils/validation/isDefined';

// Names the first computation a rule cannot hold, as the shared parser accepts formulas
export const findConditionalEvaluationUnsupportedToken = (
  node: ExpressionNode,
): string | undefined => {
  switch (node.type) {
    case 'ARITHMETIC':
      return EXPRESSION_SYMBOL_BY_ARITHMETIC_OPERATOR[node.operator];
    case 'UNARY':
      return EXPRESSION_SYMBOL_BY_UNARY_OPERATOR[node.operator];
    case 'LIST':
      return '[';
    case 'IN':
      return 'in';
    case 'CONCATENATION':
      return '||';
    case 'MEMBER':
      return `.${node.property}`;
    default:
      return getExpressionNodeChildren(node)
        .map(findConditionalEvaluationUnsupportedToken)
        .find(isDefined);
  }
};
