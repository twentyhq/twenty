import { EXPRESSION_INTERNAL_FUNCTIONS } from '@/constants/ExpressionInternalFunctions';
import { type ExpressionInternalFunctionName } from '@/types/ExpressionInternalFunctionName';

export const isExpressionInternalFunctionName = (
  name: string,
): name is ExpressionInternalFunctionName =>
  Object.prototype.hasOwnProperty.call(EXPRESSION_INTERNAL_FUNCTIONS, name);
