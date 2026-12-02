import { EXPRESSION_PREVIOUS_VARIABLE_NAME } from '@/constants/ExpressionPreviousVariableName';
import { isExpressionPreviousValuePath } from '@/utils/expression/isExpressionPreviousValuePath';

export const getExpressionPreviousValueFieldPath = (
  path: string,
): string | null =>
  isExpressionPreviousValuePath(path)
    ? path.slice(EXPRESSION_PREVIOUS_VARIABLE_NAME.length + 1)
    : null;
