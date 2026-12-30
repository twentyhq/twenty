import { isFunction, isObject, isUndefined } from '@sniptt/guards';

import { isExpressionPrefixFunctionName } from '@/expression/utils/internal/isExpressionPrefixFunctionName';
import { EXPRESSION_SYMBOL_BY_ARITHMETIC_OPERATOR } from '@/expression/constants/ExpressionSymbolByArithmeticOperator';
import { EXPRESSION_SYMBOL_BY_COMPARISON_OPERATOR } from '@/expression/constants/ExpressionSymbolByComparisonOperator';
import { EXPRESSION_SYMBOL_BY_UNARY_OPERATOR } from '@/expression/constants/ExpressionSymbolByUnaryOperator';
import { type ExpressionFieldNode } from '@/expression/types/ExpressionFieldNode';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionExtraFunctions } from '@/types/ExpressionExtraFunctions';
import { CustomError } from '@/utils/errors/CustomError';
import { expressionParser } from '@/utils/expression/expressionParser';
import { isExpressionReservedName } from '@/utils/expression/isExpressionReservedName';
import { readExpressionVariablePathOrThrow } from '@/utils/expression/internal/readExpressionVariablePathOrThrow';
import { isDefined } from '@/utils/validation/isDefined';

type ExpressionOperator = (...operands: unknown[]) => unknown;

type NamedExpressionNodeScope = {
  recordContext: Record<string, unknown>;
  variables: Record<string, unknown>;
  variableRootNames: ReadonlySet<string>;
  extraFunctionByName: ReadonlyMap<string, ExpressionExtraFunctions[string]>;
  printField: (fieldNode: ExpressionFieldNode) => string;
};

// Operators and functions are read from the text parser, so a tree and its printed text can never disagree
const binaryOperators: Record<string, ExpressionOperator> =
  expressionParser.binaryOps;
const unaryOperators: Record<string, ExpressionOperator> =
  expressionParser.unaryOps;
const expressionFunctions: Record<string, unknown> = expressionParser.functions;

const EVALUATION_ERROR_CODE = 'EXPRESSION_EVALUATION_ERROR';

// Copied from the parser with its loose anchors, so both paths refuse the same names
const PROTOTYPE_ACCESS_PATTERN = /^__proto__|prototype|constructor$/;

const assertIsNotPrototypeAccessOrThrow = ({
  name,
  errorMessage,
}: {
  name: string;
  errorMessage: string;
}): void => {
  if (PROTOTYPE_ACCESS_PATTERN.test(name)) {
    throw new CustomError(errorMessage, EVALUATION_ERROR_CODE);
  }
};

const readMemberOrThrow = ({
  value,
  property,
}: {
  value: unknown;
  property: string;
}): unknown => {
  assertIsNotPrototypeAccessOrThrow({
    name: property,
    errorMessage: 'prototype access detected in MEMBER',
  });

  // The parser reads an operator name after a dot as the operator, never as a member
  if (isExpressionReservedName({ name: property, isMember: true })) {
    throw new CustomError(`Unexpected "${property}"`, EVALUATION_ERROR_CODE);
  }

  if (!isDefined(value)) {
    throw new CustomError(
      `Cannot read "${property}" of an empty value`,
      EVALUATION_ERROR_CODE,
    );
  }

  const memberValue: unknown = Reflect.get(Object(value), property);

  if (isObject(value) && isFunction(memberValue)) {
    throw new CustomError(
      'Is not an allowed function in MEMBER.',
      EVALUATION_ERROR_CODE,
    );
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

  assertIsNotPrototypeAccessOrThrow({
    name: rootName,
    errorMessage: 'prototype access detected',
  });

  if (Object.prototype.hasOwnProperty.call(unaryOperators, rootName)) {
    throw new CustomError(
      `"${rootName}" is not a value`,
      EVALUATION_ERROR_CODE,
    );
  }

  const rootValue = Object.prototype.hasOwnProperty.call(
    expressionFunctions,
    rootName,
  )
    ? expressionFunctions[rootName]
    : recordContext[rootName];

  if (isUndefined(rootValue)) {
    throw new CustomError(
      `undefined variable: ${rootName}`,
      EVALUATION_ERROR_CODE,
    );
  }

  return memberNames.reduce<unknown>(
    (value, property) => readMemberOrThrow({ value, property }),
    rootValue,
  );
};

const callFunctionOrThrow = ({
  functionName,
  functionArguments,
  scope,
}: {
  functionName: string;
  functionArguments: unknown[];
  scope: Pick<
    NamedExpressionNodeScope,
    'recordContext' | 'extraFunctionByName'
  >;
}): unknown => {
  if (isExpressionPrefixFunctionName(functionName)) {
    const prefixOperator = unaryOperators[functionName];

    if (functionArguments.length !== 1 || !isDefined(prefixOperator)) {
      throw new CustomError(
        `${functionName} takes 1 argument`,
        EVALUATION_ERROR_CODE,
      );
    }

    return prefixOperator(functionArguments[0]);
  }

  // The language's own function wins on a name a surface also brings
  const extraFunction = Object.prototype.hasOwnProperty.call(
    expressionFunctions,
    functionName,
  )
    ? undefined
    : scope.extraFunctionByName.get(functionName);
  const callee =
    extraFunction ??
    readRecordPathOrThrow({
      path: functionName,
      recordContext: scope.recordContext,
    });

  if (!isFunction(callee)) {
    throw new CustomError(
      `${String(callee)} is not a function`,
      EVALUATION_ERROR_CODE,
    );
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
    throw new CustomError(
      `Unknown operator "${symbol}"`,
      EVALUATION_ERROR_CODE,
    );
  }

  return operator(...operands);
};

const applyBinaryOrThrow = ({
  symbol,
  left,
  right,
}: {
  symbol: string;
  left: unknown;
  right: unknown;
}) =>
  applyOperatorOrThrow({
    operators: binaryOperators,
    symbol,
    operands: [left, right],
  });

const readVariableOrThrow = ({
  path,
  scope,
}: {
  path: string;
  scope: Pick<
    NamedExpressionNodeScope,
    'variables' | 'variableRootNames' | 'recordContext'
  >;
}): unknown => {
  const [rootName = '', ...segments] = path.split('.');

  if (scope.variableRootNames.has(rootName)) {
    return readExpressionVariablePathOrThrow({
      value: scope.variables[rootName],
      segments,
    });
  }

  return readRecordPathOrThrow({ path, recordContext: scope.recordContext });
};

const readFieldOrThrow = ({
  fieldNode,
  scope,
}: {
  fieldNode: ExpressionFieldNode;
  scope: Pick<
    NamedExpressionNodeScope,
    'variables' | 'variableRootNames' | 'printField'
  >;
}): unknown => {
  const [rootName = '', ...recordSegments] = (fieldNode.record ?? '').split(
    '.',
  );

  if (!scope.variableRootNames.has(rootName)) {
    throw new CustomError(
      `undefined variable: ${rootName}`,
      EVALUATION_ERROR_CODE,
    );
  }

  return readExpressionVariablePathOrThrow({
    value: scope.variables[rootName],
    segments: [...recordSegments, ...scope.printField(fieldNode).split('.')],
  });
};

// Evaluates a tree as the text parser evaluates its printed text
export const evaluateNamedExpressionNode = ({
  node,
  scope,
}: {
  node: ExpressionNode;
  scope: NamedExpressionNodeScope;
}): unknown => {
  const evaluate = (childNode: ExpressionNode) =>
    evaluateNamedExpressionNode({ node: childNode, scope });

  switch (node.type) {
    case 'LITERAL':
      return node.value;
    case 'VARIABLE':
      return readVariableOrThrow({ path: node.path, scope });
    case 'FIELD':
      return readFieldOrThrow({ fieldNode: node, scope });
    case 'COMPARISON':
      return applyBinaryOrThrow({
        symbol: EXPRESSION_SYMBOL_BY_COMPARISON_OPERATOR[node.operator],
        left: evaluate(node.left),
        right: evaluate(node.right),
      });
    case 'GROUP': {
      const [firstChild, ...otherChildren] = node.children;

      if (!isDefined(firstChild)) {
        throw new CustomError(
          'Expression is incomplete',
          EVALUATION_ERROR_CODE,
        );
      }

      // A lone child keeps its own value, as the parser only makes a boolean of what "and" and "or" chain
      if (otherChildren.length === 0) {
        return evaluate(firstChild);
      }

      return node.logicalOperator === 'AND'
        ? node.children.every(evaluate)
        : node.children.some(evaluate);
    }
    case 'NOT':
      return applyOperatorOrThrow({
        operators: unaryOperators,
        symbol: 'not',
        operands: [evaluate(node.child)],
      });
    case 'FUNCTION_CALL':
      return callFunctionOrThrow({
        functionName: node.functionName,
        functionArguments: node.arguments.map(evaluate),
        scope,
      });
    case 'ARITHMETIC':
      return applyBinaryOrThrow({
        symbol: EXPRESSION_SYMBOL_BY_ARITHMETIC_OPERATOR[node.operator],
        left: evaluate(node.left),
        right: evaluate(node.right),
      });
    case 'CONCATENATION':
      return applyBinaryOrThrow({
        symbol: '||',
        left: evaluate(node.left),
        right: evaluate(node.right),
      });
    case 'UNARY':
      return applyOperatorOrThrow({
        operators: unaryOperators,
        symbol: EXPRESSION_SYMBOL_BY_UNARY_OPERATOR[node.operator],
        operands: [evaluate(node.operand)],
      });
    case 'IN':
      return applyBinaryOrThrow({
        symbol: 'in',
        left: evaluate(node.value),
        right: evaluate(node.list),
      });
    case 'LIST':
      return node.items.map(evaluate);
    case 'MEMBER':
      return readMemberOrThrow({
        value: evaluate(node.object),
        property: node.property,
      });
  }
};
