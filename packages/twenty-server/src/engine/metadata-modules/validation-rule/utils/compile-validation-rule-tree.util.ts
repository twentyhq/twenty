/* @license Enterprise */

import { type ExpressionNode } from 'twenty-shared/expression';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import {
  compileValidationRuleExpression,
  parseExpressionNode,
  resolveExpressionFieldReferences,
} from 'twenty-shared/utils';

export const compileValidationRuleTree = ({
  expression,
  fields,
  isParseOnly = false,
  variableRootNames,
  shouldAllowPreviousRelationId,
}: {
  expression: string;
  fields: ExpressionFieldDescriptor[];
  isParseOnly?: boolean;
  variableRootNames?: string[];
  shouldAllowPreviousRelationId?: boolean;
}):
  | { isValid: true; tree: ExpressionNode }
  | { isValid: false; errorMessage: string } => {
  if (!isParseOnly) {
    const compilation = compileValidationRuleExpression({
      expression,
      fields,
      variableRootNames,
      shouldAllowPreviousRelationId,
    });

    if (!compilation.isValid) {
      return { isValid: false, errorMessage: compilation.errorMessage };
    }
  }

  const parsing = parseExpressionNode(expression);

  if (!parsing.isValid) {
    return { isValid: false, errorMessage: parsing.errorMessage };
  }

  return {
    isValid: true,
    tree: resolveExpressionFieldReferences({ node: parsing.node, fields }),
  };
};
