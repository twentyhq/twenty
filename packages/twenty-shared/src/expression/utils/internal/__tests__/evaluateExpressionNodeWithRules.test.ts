import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionNodeEvaluationRules } from '@/expression/types/ExpressionNodeEvaluationRules';
import { evaluateExpressionNodeWithRules } from '@/expression/utils/internal/evaluateExpressionNodeWithRules';

const LIMITED_RULES: ExpressionNodeEvaluationRules = {
  readVariable: ({ path }) => `variable ${path}`,
  readField: ({ fieldUniversalIdentifier }) =>
    `field ${fieldUniversalIdentifier}`,
  compare: ({ operator, left, right }) => [operator, left, right],
  combineGroup: ({ logicalOperator, children, evaluate }) => [
    logicalOperator,
    ...children.map(evaluate),
  ],
  negate: (value) => ['NOT', value],
  callFunction: ({ functionName, functionArguments }) => [
    functionName,
    ...functionArguments,
  ],
};

const ONE: ExpressionNode = { type: 'LITERAL', value: 1 };
const TWO: ExpressionNode = { type: 'LITERAL', value: 2 };

describe('evaluateExpressionNodeWithRules', () => {
  it('should hand every child value to the rule of its parent', () => {
    expect(
      evaluateExpressionNodeWithRules({
        node: {
          type: 'GROUP',
          logicalOperator: 'OR',
          children: [
            {
              type: 'COMPARISON',
              operator: 'EQUAL',
              left: { type: 'VARIABLE', path: 'user.name' },
              right: ONE,
            },
            {
              type: 'NOT',
              child: {
                type: 'FUNCTION_CALL',
                functionName: 'isDefined',
                arguments: [{ type: 'FIELD', fieldUniversalIdentifier: 'id' }],
              },
            },
          ],
        },
        rules: LIMITED_RULES,
      }),
    ).toEqual([
      'OR',
      ['EQUAL', 'variable user.name', 1],
      ['NOT', ['isDefined', 'field id']],
    ]);
  });

  it('should refuse a node kind the language has no rule for, wherever it sits', () => {
    expect(() =>
      evaluateExpressionNodeWithRules({
        node: {
          type: 'NOT',
          child: { type: 'ARITHMETIC', operator: 'ADD', left: ONE, right: TWO },
        },
        rules: LIMITED_RULES,
      }),
    ).toThrow('Unsupported node "ARITHMETIC"');
  });

  it('should evaluate the other node kinds with the extended rules', () => {
    expect(
      evaluateExpressionNodeWithRules({
        node: {
          type: 'IN',
          value: { type: 'ARITHMETIC', operator: 'ADD', left: ONE, right: TWO },
          list: { type: 'LIST', items: [ONE, TWO] },
        },
        rules: {
          ...LIMITED_RULES,
          extended: {
            applyArithmetic: ({ operator, left, right }) => [
              operator,
              left,
              right,
            ],
            concatenate: ({ left, right }) => ['CONCATENATE', left, right],
            applyUnary: ({ operator, operand }) => [operator, operand],
            isIn: ({ value, list }) => ['IN', value, list],
            readMember: ({ value, property }) => ['MEMBER', value, property],
          },
        },
      }),
    ).toEqual(['IN', ['ADD', 1, 2], [1, 2]]);
  });
});
