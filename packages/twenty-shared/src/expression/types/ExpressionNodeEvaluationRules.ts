import { type ExpressionArithmeticOperator } from '@/expression/types/ExpressionArithmeticOperator';
import { type ExpressionComparisonOperator } from '@/expression/types/ExpressionComparisonOperator';
import { type ExpressionFieldNode } from '@/expression/types/ExpressionFieldNode';
import { type ExpressionLogicalOperator } from '@/expression/types/ExpressionLogicalOperator';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionUnaryOperator } from '@/expression/types/ExpressionUnaryOperator';
import { type ExpressionVariableNode } from '@/expression/types/ExpressionVariableNode';

type ExpressionNodeExtendedEvaluationRules = {
  applyArithmetic: (params: {
    operator: ExpressionArithmeticOperator;
    left: unknown;
    right: unknown;
  }) => unknown;
  concatenate: (params: { left: unknown; right: unknown }) => unknown;
  applyUnary: (params: {
    operator: ExpressionUnaryOperator;
    operand: unknown;
  }) => unknown;
  isIn: (params: { value: unknown; list: unknown }) => unknown;
  readMember: (params: { value: unknown; property: string }) => unknown;
};

// What each node kind means to one expression language; the walk itself is evaluateExpressionNodeWithRules
export type ExpressionNodeEvaluationRules = {
  readVariable: (node: ExpressionVariableNode) => unknown;
  readField: (node: ExpressionFieldNode) => unknown;
  compare: (params: {
    operator: ExpressionComparisonOperator;
    left: unknown;
    right: unknown;
  }) => unknown;
  combineGroup: (params: {
    logicalOperator: ExpressionLogicalOperator;
    children: ExpressionNode[];
    evaluate: (childNode: ExpressionNode) => unknown;
  }) => unknown;
  negate: (value: unknown) => unknown;
  callFunction: (params: {
    functionName: string;
    functionArguments: unknown[];
  }) => unknown;
  // Absent for a language limited to the kinds above: its trees are refused on the other kinds
  extended?: ExpressionNodeExtendedEvaluationRules;
};
