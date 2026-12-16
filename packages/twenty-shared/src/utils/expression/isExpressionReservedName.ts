import { EXPRESSION_NOW_VARIABLE_NAME } from '@/constants/ExpressionNowVariableName';
import { EXPRESSION_PREVIOUS_VARIABLE_NAME } from '@/constants/ExpressionPreviousVariableName';
import { expressionParser } from '@/utils/expression/expressionParser';

export const isExpressionReservedName = ({
  name,
  isMember,
}: {
  name: string;
  isMember: boolean;
}): boolean =>
  (!isMember &&
    (name === EXPRESSION_NOW_VARIABLE_NAME ||
      name === EXPRESSION_PREVIOUS_VARIABLE_NAME ||
      name in expressionParser.functions)) ||
  name in expressionParser.unaryOps ||
  name in expressionParser.binaryOps ||
  name in expressionParser.consts;
