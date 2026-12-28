import {
  type ExpressionNode,
  parseStoredExpressionTree,
} from 'twenty-shared/expression';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import {
  compileValidationRuleExpression,
  isDefined,
  parseExpressionNode,
  resolveExpressionFieldReferences,
} from 'twenty-shared/utils';

export const compileLegacyTriggerConditionTree = ({
  condition,
  fields,
}: {
  condition: string;
  fields: ExpressionFieldDescriptor[];
}): ExpressionNode | undefined => {
  if (!compileValidationRuleExpression({ expression: condition, fields }).isValid) {
    return undefined;
  }

  const parsing = parseExpressionNode(condition);

  if (!parsing.isValid) {
    return undefined;
  }

  const tree = resolveExpressionFieldReferences({ node: parsing.node, fields });

  return isDefined(parseStoredExpressionTree({ tree })) ? tree : undefined;
};
