import { isFunction, isObject } from '@sniptt/guards';

import { isExpressionPrefixFunctionName } from '@/expression/utils/internal/isExpressionPrefixFunctionName';
import { EXPRESSION_SYMBOL_BY_ARITHMETIC_OPERATOR } from '@/expression/constants/ExpressionSymbolByArithmeticOperator';
import { EXPRESSION_SYMBOL_BY_COMPARISON_OPERATOR } from '@/expression/constants/ExpressionSymbolByComparisonOperator';
import { EXPRESSION_SYMBOL_BY_UNARY_OPERATOR } from '@/expression/constants/ExpressionSymbolByUnaryOperator';
import { type ExpressionFieldNode } from '@/expression/types/ExpressionFieldNode';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { expressionParser } from '@/utils/expression/expressionParser';
import { isExpressionReservedName } from '@/utils/expression/isExpressionReservedName';
import { readExpressionVariablePath } from '@/utils/expression/internal/readExpressionVariablePath';
import { isDefined } from '@/utils/validation/isDefined';

type ExpressionOperator = (...operands: unknown[]) => unknown;

type NamedExpressionNodeScope = {
  // What buildExpressionEvaluationContext made of the evaluated record
  recordContext: Record<string, unknown>;
  variables: Record<string, unknown>;
  variableRootNames: ReadonlySet<string>;
  printField: (fieldNode: ExpressionFieldNode) => string;
};

// Operators and functions are read from the text parser, so a tree and its printed text can never disagree
const binaryOperators: Record<string, ExpressionOperator> =
  expressionParser.binaryOps;
const unaryOperators: Record<string, ExpressionOperator> =
  expressionParser.unaryOps;
const expressionFunctions: Record<string, unknown> = expressionParser.functions;

// The parser's own guard, kept as it writes it
const PROTOTYPE_ACCESS_PATTERN = /^__proto__|prototype|constructor$/;

const readMemberOrThrow = (value: unknown, property: string): unknown => {
  if (PROTOTYPE_ACCESS_PATTERN.test(property)) {
    throw new Error('prototype access detected in MEMBER');
  }

  // The parser reads an operator name after a dot as the operator, never as a member
  if (isExpressionReservedName({ name: property, isMember: true })) {
    throw new Error(`Unexpected "${property}"`);
  }

  if (!isDefined(value)) {
    throw new Error(`Cannot read "${property}" of an empty value`);
  }

  const memberValue: unknown = Reflect.get(Object(value), property);

  if (isObject(value) && isFunction(memberValue)) {
    throw new Error('Is not an allowed function in MEMBER.');
  }

  return memberValue;
};

const readRecordPathOrThrow = ({
  path,
  recordContext,
}: {
  path: string;
  recordContext: Record<string, unknown>;
}): unknown => {
  const [rootName = '', ...memberNames] = path.split('.');

  if (PROTOTYPE_ACCESS_PATTERN.test(rootName)) {
    throw new Error('prototype access detected');
  }

  if (Object.prototype.hasOwnProperty.call(unaryOperators, rootName)) {
    throw new Error(`"${rootName}" is not a value`);
  }

  const rootValue = Object.prototype.hasOwnProperty.call(
    expressionFunctions,
    rootName,
  )
    ? expressionFunctions[rootName]
    : recordContext[rootName];

  if (rootValue === undefined) {
    throw new Error(`undefined variable: ${rootName}`);
  }

  return memberNames.reduce<unknown>(readMemberOrThrow, rootValue);
};

const callFunctionOrThrow = ({
  functionName,
  functionArguments,
  scope,
}: {
  functionName: string;
  functionArguments: unknown[];
  scope: NamedExpressionNodeScope;
}): unknown => {
  if (isExpressionPrefixFunctionName(functionName)) {
    const prefixOperator = unaryOperators[functionName];

    if (functionArguments.length !== 1 || !isDefined(prefixOperator)) {
      throw new Error(`${functionName} takes 1 argument`);
    }

    return prefixOperator(functionArguments[0]);
  }

  const callee = readRecordPathOrThrow({
    path: functionName,
    recordContext: scope.recordContext,
  });

  if (!isFunction(callee)) {
    throw new Error(`${String(callee)} is not a function`);
  }

  return Reflect.apply(callee, undefined, functionArguments);
};

const applyOperatorOrThrow = ({
  operators,
  symbol,
  operands,
}: {
  operators: Record<string, ExpressionOperator>;
  symbol: string;
  operands: unknown[];
}): unknown => {
  const operator = operators[symbol];

  if (!isDefined(operator)) {
    throw new Error(`Unknown operator "${symbol}"`);
  }

  return operator(...operands);
};

export const evaluateNamedExpressionNode = ({
  node,
  scope,
}: {
  node: ExpressionNode;
  scope: NamedExpressionNodeScope;
}): unknown => {
  const evaluate = (childNode: ExpressionNode) =>
    evaluateNamedExpressionNode({ node: childNode, scope });

  const applyBinary = ({
    symbol,
    left,
    right,
  }: {
    symbol: string;
    left: ExpressionNode;
    right: ExpressionNode;
  }) =>
    applyOperatorOrThrow({
      operators: binaryOperators,
      symbol,
      operands: [evaluate(left), evaluate(right)],
    });

  switch (node.type) {
    case 'LITERAL':
      return node.value;
    case 'VARIABLE': {
      const [rootName = '', ...segments] = node.path.split('.');

      return scope.variableRootNames.has(rootName)
        ? readExpressionVariablePath({
            value: scope.variables[rootName],
            segments,
          })
        : readRecordPathOrThrow({
            path: node.path,
            recordContext: scope.recordContext,
          });
    }
    case 'FIELD': {
      const [rootName = '', ...recordSegments] = (node.record ?? '').split('.');

      if (!scope.variableRootNames.has(rootName)) {
        throw new Error(`undefined variable: ${rootName}`);
      }

      return readExpressionVariablePath({
        value: scope.variables[rootName],
        segments: [...recordSegments, ...scope.printField(node).split('.')],
      });
    }
    case 'COMPARISON':
      return applyBinary({
        symbol: EXPRESSION_SYMBOL_BY_COMPARISON_OPERATOR[node.operator],
        left: node.left,
        right: node.right,
      });
    case 'ARITHMETIC':
      return applyBinary({
        symbol: EXPRESSION_SYMBOL_BY_ARITHMETIC_OPERATOR[node.operator],
        left: node.left,
        right: node.right,
      });
    case 'CONCATENATION':
      return applyBinary({ symbol: '||', left: node.left, right: node.right });
    case 'IN':
      return applyBinary({ symbol: 'in', left: node.value, right: node.list });
    case 'GROUP': {
      const [firstChild, ...otherChildren] = node.children;

      if (!isDefined(firstChild)) {
        throw new Error('Expression is incomplete');
      }

      // One child is that child's own value; more are folded as the parser chains "and" and "or", stopping at the first decisive one
      return otherChildren.reduce<unknown>(
        (result, childNode) =>
          node.logicalOperator === 'AND'
            ? Boolean(result) && Boolean(evaluate(childNode))
            : Boolean(result) || Boolean(evaluate(childNode)),
        evaluate(firstChild),
      );
    }
    case 'NOT':
      return applyOperatorOrThrow({
        operators: unaryOperators,
        symbol: 'not',
        operands: [evaluate(node.child)],
      });
    case 'UNARY':
      return applyOperatorOrThrow({
        operators: unaryOperators,
        symbol: EXPRESSION_SYMBOL_BY_UNARY_OPERATOR[node.operator],
        operands: [evaluate(node.operand)],
      });
    case 'LIST':
      return node.items.map(evaluate);
    case 'MEMBER':
      return readMemberOrThrow(evaluate(node.object), node.property);
    case 'FUNCTION_CALL':
      return callFunctionOrThrow({
        functionName: node.functionName,
        functionArguments: node.arguments.map(evaluate),
        scope,
      });
  }
};
