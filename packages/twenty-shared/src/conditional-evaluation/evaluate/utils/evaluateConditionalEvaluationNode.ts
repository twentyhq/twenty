import { isFunction, isNull, isObject, isString } from '@sniptt/guards';

import { CONDITIONAL_EVALUATION_FUNCTIONS } from '@/conditional-evaluation/common/constants/ConditionalEvaluationFunctions';
import { type ExpressionComparisonOperator } from '@/expression/types/ExpressionComparisonOperator';
import { type ConditionalEvaluationNode } from '@/conditional-evaluation/common/types/ConditionalEvaluationNode';
import { FORBIDDEN_PROPERTY_NAMES } from '@/constants/ForbiddenPropertyNames';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionNodeEvaluationRules } from '@/expression/types/ExpressionNodeEvaluationRules';
import { evaluateExpressionNodeWithRules } from '@/expression/utils/internal/evaluateExpressionNodeWithRules';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { buildExpressionFieldPrinter } from '@/utils/expression/buildExpressionFieldPrinter';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';
import { isDefined } from '@/utils/validation/isDefined';

type EvaluationContext = Record<string, unknown>;

const CONDITIONAL_EVALUATION_FUNCTION_BY_NAME = new Map(
  Object.entries(CONDITIONAL_EVALUATION_FUNCTIONS),
);

const isForbiddenPathSegment = (segment: string) =>
  FORBIDDEN_PROPERTY_NAMES.has(segment);

const readPathSegmentOrThrow = (value: unknown, segment: string): unknown => {
  if (!isDefined(value) || isForbiddenPathSegment(segment)) {
    throw new Error(`Cannot read "${segment}"`);
  }

  const segmentValue: unknown = Reflect.get(Object(value), segment);

  if (isObject(value) && isFunction(segmentValue)) {
    throw new Error(`"${segment}" is not a value`);
  }

  return segmentValue;
};

const readFieldPathSegmentOrThrow = (value: unknown, segment: string) =>
  isNull(value) ? null : readPathSegmentOrThrow(value, segment);

const readPathOrThrow = ({
  path,
  context,
  readSegmentOrThrow = readPathSegmentOrThrow,
}: {
  path: string;
  context: EvaluationContext;
  readSegmentOrThrow?: (value: unknown, segment: string) => unknown;
}): unknown => {
  const [rootName, ...segments] = path.split('.');

  if (!isDefined(rootName) || isForbiddenPathSegment(rootName)) {
    throw new Error(`Cannot read "${path}"`);
  }

  const rootValue = context[rootName];

  if (rootValue === undefined || isFunction(rootValue)) {
    throw new Error(`Undefined variable "${rootName}"`);
  }

  return segments.reduce<unknown>(readSegmentOrThrow, rootValue);
};

const toOrderedOperand = (value: unknown): unknown =>
  isObject(value) || isFunction(value) ? String(value) : value;

const compareValues = ({
  operator,
  left,
  right,
}: {
  operator: ExpressionComparisonOperator;
  left: unknown;
  right: unknown;
}): boolean => {
  if (operator === 'EQUAL') {
    return left === right;
  }

  if (operator === 'NOT_EQUAL') {
    return left !== right;
  }

  if (!isDefined(left) || !isDefined(right)) {
    return false;
  }

  const leftOperand = toOrderedOperand(left);
  const rightOperand = toOrderedOperand(right);
  const [leftOrdered, rightOrdered] =
    isString(leftOperand) && isString(rightOperand)
      ? [leftOperand, rightOperand]
      : [Number(leftOperand), Number(rightOperand)];

  switch (operator) {
    case 'LESS_THAN':
      return leftOrdered < rightOrdered;
    case 'LESS_THAN_OR_EQUAL':
      return leftOrdered <= rightOrdered;
    case 'GREATER_THAN':
      return leftOrdered > rightOrdered;
    case 'GREATER_THAN_OR_EQUAL':
      return leftOrdered >= rightOrdered;
  }
};

const findFieldOrThrow = ({
  fields,
  universalIdentifier,
}: {
  fields: ExpressionFieldDescriptor[];
  universalIdentifier: string;
}): ExpressionFieldDescriptor => {
  const field = fields.find(
    (candidateField) =>
      candidateField.universalIdentifier === universalIdentifier,
  );

  if (!isDefined(field)) {
    throw new Error(`Unknown field "${universalIdentifier}"`);
  }

  return field;
};

const buildConditionalEvaluationRules = ({
  context,
  fields,
}: {
  context: EvaluationContext;
  fields: ExpressionFieldDescriptor[];
}): ExpressionNodeEvaluationRules => {
  const printField = buildExpressionFieldPrinter({ fields });

  return {
    readVariable: ({ path }) => readPathOrThrow({ path, context }),
    readField: (fieldNode) => {
      const record = readPathOrThrow({
        path: fieldNode.record ?? '',
        context,
      });

      if (!isPlainObject(record)) {
        throw new Error(`"${fieldNode.record}" is not a record`);
      }

      const rootField = findFieldOrThrow({
        fields,
        universalIdentifier:
          fieldNode.relationFieldUniversalIdentifier ??
          fieldNode.fieldUniversalIdentifier,
      });

      if (isDefined(fieldNode.relationFieldUniversalIdentifier)) {
        findFieldOrThrow({
          fields: rootField.relationTargetFields ?? [],
          universalIdentifier: fieldNode.fieldUniversalIdentifier,
        });
      }

      return readPathOrThrow({
        path: printField(fieldNode),
        context: record,
        readSegmentOrThrow: readFieldPathSegmentOrThrow,
      });
    },
    compare: compareValues,
    combineGroup: ({ logicalOperator, children, evaluate }) => {
      const isChildTruthy = (childNode: ExpressionNode) =>
        Boolean(evaluate(childNode));

      return logicalOperator === 'AND'
        ? children.every(isChildTruthy)
        : children.some(isChildTruthy);
    },
    negate: (value) => !value,
    callFunction: ({ functionName, functionArguments }) => {
      const conditionalEvaluationFunction =
        CONDITIONAL_EVALUATION_FUNCTION_BY_NAME.get(functionName);

      if (!isDefined(conditionalEvaluationFunction)) {
        throw new Error(`Unknown function "${functionName}"`);
      }

      return Reflect.apply(
        conditionalEvaluationFunction,
        undefined,
        functionArguments,
      );
    },
  };
};

export const evaluateConditionalEvaluationNode = ({
  node,
  context,
  fields = [],
}: {
  node: ConditionalEvaluationNode | null | undefined;
  context: EvaluationContext;
  fields?: ExpressionFieldDescriptor[];
}): boolean => {
  if (!isDefined(node)) {
    return true;
  }

  try {
    return (
      evaluateExpressionNodeWithRules({
        node,
        rules: buildConditionalEvaluationRules({ context, fields }),
      }) === true
    );
  } catch {
    return false;
  }
};
