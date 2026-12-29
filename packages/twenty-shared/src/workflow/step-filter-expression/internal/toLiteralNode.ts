import { type ExpressionNode } from '@/expression/types/ExpressionNode';

export const toLiteralNode = (
  value: string | number | boolean,
): ExpressionNode => ({ type: 'LITERAL', value });
