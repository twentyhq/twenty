import { isFunction, isNull, isObject, isString } from '@sniptt/guards';

import { CONDITIONAL_EVALUATION_FUNCTIONS } from '@/conditional-evaluation/common/constants/ConditionalEvaluationFunctions';
import { type ExpressionComparisonOperator } from '@/expression/types/ExpressionComparisonOperator';
import { type ConditionalEvaluationNode } from '@/conditional-evaluation/common/types/ConditionalEvaluationNode';
import { FORBIDDEN_PROPERTY_NAMES } from '@/constants/ForbiddenPropertyNames';
import { type ExpressionFieldNode } from '@/expression/types/ExpressionFieldNode';
import { type ValidationRuleFieldDescriptor } from '@/types/ValidationRuleFieldDescriptor';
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
  fields: ValidationRuleFieldDescriptor[];
  universalIdentifier: string;
}): ValidationRuleFieldDescriptor => {
  const field = fields.find(
    (candidateField) =>
      candidateField.universalIdentifier === universalIdentifier,
  );

  if (!isDefined(field)) {
    throw new Error(`Unknown field "${universalIdentifier}"`);
  }

  return field;
};

const computeNodeValue = ({
  node,
  context,
  fields,
  printField,
}: {
  node: ConditionalEvaluationNode;
  context: EvaluationContext;
  fields: ValidationRuleFieldDescriptor[];
  printField: (fieldNode: ExpressionFieldNode) => string;
}): unknown => {
  const computeChildValue = (childNode: ConditionalEvaluationNode) =>
    computeNodeValue({ node: childNode, context, fields, printField });

  switch (node.type) {
    case 'LITERAL':
      return node.value;
    case 'VARIABLE':
      return readPathOrThrow({ path: node.path, context });
    case 'FIELD': {
      const record = readPathOrThrow({ path: node.record ?? '', context });

      if (!isPlainObject(record)) {
        throw new Error(`"${node.record}" is not a record`);
      }

      const rootField = findFieldOrThrow({
        fields,
        universalIdentifier:
          node.relationFieldUniversalIdentifier ??
          node.fieldUniversalIdentifier,
      });

      if (isDefined(node.relationFieldUniversalIdentifier)) {
        findFieldOrThrow({
          fields: rootField.relationTargetFields ?? [],
          universalIdentifier: node.fieldUniversalIdentifier,
        });
      }

      return readPathOrThrow({
        path: printField(node),
        context: record,
        readSegmentOrThrow: readFieldPathSegmentOrThrow,
      });
    }
    case 'COMPARISON':
      return compareValues({
        operator: node.operator,
        left: computeChildValue(node.left),
        right: computeChildValue(node.right),
      });
    case 'GROUP': {
      const isChildTruthy = (childNode: ConditionalEvaluationNode) =>
        Boolean(computeChildValue(childNode));

      if (node.logicalOperator === 'AND') {
        return node.children.every(isChildTruthy);
      }

      return node.children.some(isChildTruthy);
    }
    case 'NOT':
      return !computeChildValue(node.child);
    case 'FUNCTION_CALL': {
      const conditionalEvaluationFunction =
        CONDITIONAL_EVALUATION_FUNCTION_BY_NAME.get(node.functionName);

      if (!isDefined(conditionalEvaluationFunction)) {
        throw new Error(`Unknown function "${node.functionName}"`);
      }

      return Reflect.apply(
        conditionalEvaluationFunction,
        undefined,
        node.arguments.map(computeChildValue),
      );
    }
  }
};

export const evaluateConditionalEvaluationNode = ({
  node,
  context,
  fields = [],
}: {
  node: ConditionalEvaluationNode | null | undefined;
  context: EvaluationContext;
  fields?: ValidationRuleFieldDescriptor[];
}): boolean => {
  if (!isDefined(node)) {
    return true;
  }

  try {
    return (
      computeNodeValue({
        node,
        context,
        fields,
        printField: buildExpressionFieldPrinter({ fields }),
      }) === true
    );
  } catch {
    return false;
  }
};
