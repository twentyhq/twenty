import {
  EXPRESSION_FUNCTIONS,
  EXPRESSION_NOW_VARIABLE_NAME,
  EXPRESSION_PREVIOUS_VARIABLE_NAME,
} from 'twenty-shared/constants';
import { CONDITIONAL_EVALUATION_FUNCTIONS } from 'twenty-shared/conditional-evaluation';
import { isPlainObject } from 'twenty-shared/utils';

export type RuleExpression = {
  readonly source: string;
  readonly isCompound: boolean;
};

export type RuleExpressionOperand = RuleExpression | string | number | boolean;

type RuleExpressionOperands<TParameters extends unknown[]> = {
  [TIndex in keyof TParameters]: RuleExpressionOperand;
};

type RuleExpressionFunctionBuilders = {
  [TName in keyof typeof EXPRESSION_FUNCTIONS]: (
    ...operands: RuleExpressionOperands<
      Parameters<(typeof EXPRESSION_FUNCTIONS)[TName]['evaluate']>
    >
  ) => RuleExpression;
} & {
  [TName in keyof typeof CONDITIONAL_EVALUATION_FUNCTIONS]: (
    ...operands: RuleExpressionOperands<
      Parameters<(typeof CONDITIONAL_EVALUATION_FUNCTIONS)[TName]>
    >
  ) => RuleExpression;
};

export const isRuleExpression = (value: unknown): value is RuleExpression =>
  isPlainObject(value) && 'isCompound' in value;

const toLiteralOrThrow = (value: string | number | boolean): string => {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new Error(`A rule expression can't compare with ${value}`);
  }

  return JSON.stringify(value);
};

const toSource = (operand: RuleExpressionOperand): string => {
  if (!isRuleExpression(operand)) {
    return toLiteralOrThrow(operand);
  }

  return operand.isCompound ? `(${operand.source})` : operand.source;
};

const buildAtom = (source: string): RuleExpression => ({
  source,
  isCompound: false,
});

const buildCompound = (source: string): RuleExpression => ({
  source,
  isCompound: true,
});

const buildBinary =
  (operator: string) =>
  (left: RuleExpressionOperand, right: RuleExpressionOperand) =>
    buildCompound(`${toSource(left)} ${operator} ${toSource(right)}`);

const buildLogical =
  (operator: string) =>
  (...operands: RuleExpressionOperand[]) =>
    operands.length === 1 && isRuleExpression(operands[0])
      ? operands[0]
      : buildCompound(operands.map(toSource).join(` ${operator} `));

const functionBuilders = Object.fromEntries(
  [
    ...Object.keys(EXPRESSION_FUNCTIONS),
    ...Object.keys(CONDITIONAL_EVALUATION_FUNCTIONS),
  ].map((name) => [
    name,
    (...operands: RuleExpressionOperand[]) =>
      buildAtom(`${name}(${operands.map(toSource).join(', ')})`),
  ]),
) as unknown as RuleExpressionFunctionBuilders;

export const ruleExpression = {
  ...functionBuilders,
  field: (path: string) => buildAtom(path),
  previous: (path: string) =>
    buildAtom(`${EXPRESSION_PREVIOUS_VARIABLE_NAME}.${path}`),
  now: buildAtom(EXPRESSION_NOW_VARIABLE_NAME),
  and: buildLogical('and'),
  or: buildLogical('or'),
  not: (operand: RuleExpressionOperand) =>
    buildCompound(`not ${toSource(operand)}`),
  eq: buildBinary('=='),
  notEq: buildBinary('!='),
  gt: buildBinary('>'),
  gte: buildBinary('>='),
  lt: buildBinary('<'),
  lte: buildBinary('<='),
  add: buildBinary('+'),
  subtract: buildBinary('-'),
  multiply: buildBinary('*'),
  divide: buildBinary('/'),
  isIn: (
    value: RuleExpressionOperand,
    list: readonly (string | number | boolean)[],
  ) =>
    buildCompound(
      `${toSource(value)} in [${list.map(toLiteralOrThrow).join(', ')}]`,
    ),
};
