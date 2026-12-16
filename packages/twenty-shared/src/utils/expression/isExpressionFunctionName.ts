import { EXPRESSION_FUNCTIONS } from '@/constants/ExpressionFunctions';
import { type ExpressionFunctionName } from '@/types/ExpressionFunctionName';

export const isExpressionFunctionName = (
  name: string,
): name is ExpressionFunctionName =>
  Object.prototype.hasOwnProperty.call(EXPRESSION_FUNCTIONS, name);
