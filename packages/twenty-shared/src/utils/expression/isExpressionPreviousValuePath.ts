import { EXPRESSION_PREVIOUS_VARIABLE_NAME } from '@/constants/ExpressionPreviousVariableName';

export const isExpressionPreviousValuePath = (path: string): boolean =>
  path.startsWith(`${EXPRESSION_PREVIOUS_VARIABLE_NAME}.`);
