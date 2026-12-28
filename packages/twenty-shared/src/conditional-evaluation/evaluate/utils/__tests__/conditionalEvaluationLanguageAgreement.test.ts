import { type ConditionalEvaluationNode } from '@/conditional-evaluation/common/types/ConditionalEvaluationNode';
import { evaluateConditionalEvaluationNode } from '@/conditional-evaluation/evaluate/utils/evaluateConditionalEvaluationNode';
import { type ExpressionEvaluationResult } from '@/types/ExpressionEvaluationResult';
import { createExpressionNodeEvaluator } from '@/utils/expression/createExpressionNodeEvaluator';

const CONTEXT = {
  user: {
    name: 'Ada',
    age: 30,
    nickname: null,
    joinedAt: '2024-01-01',
    tags: ['a'],
  },
};

const variable = (path: string): ConditionalEvaluationNode => ({
  type: 'VARIABLE',
  path,
});

const literal = (value: string | number): ConditionalEvaluationNode => ({
  type: 'LITERAL',
  value,
});

const evaluated = (value: unknown): ExpressionEvaluationResult => ({
  status: 'evaluated',
  value,
});

type LanguageCase = {
  name: string;
  node: ConditionalEvaluationNode;
  conditionalEvaluation: boolean;
  expression: ExpressionEvaluationResult;
};

const LANGUAGE_CASES: LanguageCase[] = [
  {
    name: 'equal strings',
    node: {
      type: 'COMPARISON',
      operator: 'EQUAL',
      left: variable('user.name'),
      right: literal('Ada'),
    },
    conditionalEvaluation: true,
    expression: evaluated(true),
  },
  {
    name: 'a number against its text',
    node: {
      type: 'COMPARISON',
      operator: 'EQUAL',
      left: variable('user.age'),
      right: literal('30'),
    },
    conditionalEvaluation: false,
    expression: evaluated(false),
  },
  {
    name: 'an ordered comparison with an empty side',
    node: {
      type: 'COMPARISON',
      operator: 'LESS_THAN',
      left: variable('user.nickname'),
      right: literal(1),
    },
    conditionalEvaluation: false,
    expression: evaluated(false),
  },
  {
    name: 'a missing property under not',
    node: { type: 'NOT', child: variable('user.missing') },
    conditionalEvaluation: true,
    expression: evaluated(true),
  },
  {
    name: 'a function both languages have',
    node: {
      type: 'FUNCTION_CALL',
      functionName: 'includes',
      arguments: [variable('user.tags'), literal('a')],
    },
    conditionalEvaluation: true,
    expression: evaluated(true),
  },
  {
    name: 'one date written two ways',
    node: {
      type: 'COMPARISON',
      operator: 'EQUAL',
      left: variable('user.joinedAt'),
      right: literal('2024-01-01T00:00:00.000Z'),
    },
    conditionalEvaluation: true,
    expression: evaluated(true),
  },
  {
    name: 'a missing property against an empty one',
    node: {
      type: 'COMPARISON',
      operator: 'EQUAL',
      left: variable('user.missing'),
      right: variable('user.nickname'),
    },
    conditionalEvaluation: true,
    expression: evaluated(true),
  },
  {
    name: 'a read through a missing property',
    node: { type: 'NOT', child: variable('user.missing.deep') },
    conditionalEvaluation: true,
    expression: evaluated(true),
  },
  {
    name: 'a variable nobody provided',
    node: { type: 'NOT', child: variable('unknownVariable') },
    conditionalEvaluation: true,
    expression: evaluated(true),
  },
  {
    name: 'an empty all-of group',
    node: { type: 'GROUP', logicalOperator: 'AND', children: [] },
    conditionalEvaluation: false,
    expression: { status: 'errored', errorMessage: 'Expression is incomplete' },
  },
  {
    name: 'a group of one value that is not a boolean',
    node: { type: 'GROUP', logicalOperator: 'AND', children: [literal('x')] },
    conditionalEvaluation: false,
    expression: evaluated('x'),
  },
];

const evaluateWithBothLanguages = (node: ConditionalEvaluationNode) => ({
  conditionalEvaluation: evaluateConditionalEvaluationNode({
    node,
    context: CONTEXT,
  }),
  expression: createExpressionNodeEvaluator({
    node,
    fields: [],
    variableRootNames: ['user', 'unknownVariable'],
  })({ now: '2025-01-01T00:00:00.000Z', variables: CONTEXT }),
});

describe('conditional evaluation against the expression language', () => {
  it.each(LANGUAGE_CASES)(
    'should agree on $name',
    ({ node, conditionalEvaluation, expression }) => {
      expect(evaluateWithBothLanguages(node)).toEqual({
        conditionalEvaluation,
        expression,
      });
    },
  );

  it('should keep the array property functions out of the expression language', () => {
    const node: ConditionalEvaluationNode = {
      type: 'FUNCTION_CALL',
      functionName: 'someEquals',
      arguments: [variable('user.pets'), literal('name'), literal('Rex')],
    };

    expect(
      evaluateConditionalEvaluationNode({
        node,
        context: { user: { pets: [{ name: 'Rex' }] } },
      }),
    ).toBe(true);
    expect(evaluateWithBothLanguages(node).expression.status).toBe('errored');
  });
});
