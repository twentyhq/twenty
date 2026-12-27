import { isBoolean, isNumber, isObject, isString } from '@sniptt/guards';

import { isExpressionValueDefined } from '@/utils/expression/isExpressionValueDefined';

const toPrimitive = (value: NonNullable<unknown>): unknown =>
  isObject(value) ? String(value) : value;

const toComparableNumber = (value: unknown): number =>
  isNumber(value) || isString(value) || isBoolean(value)
    ? Number(value)
    : Number.NaN;

// How untyped values of an event payload are matched: a number, a boolean and the text that writes them are equal
export const areExpressionValuesLooselyEqual = (
  left: unknown,
  right: unknown,
): boolean => {
  if (!isExpressionValueDefined(left) || !isExpressionValueDefined(right)) {
    return !isExpressionValueDefined(left) && !isExpressionValueDefined(right);
  }

  if (isObject(left) && isObject(right)) {
    return left === right;
  }

  const leftPrimitive = toPrimitive(left);
  const rightPrimitive = toPrimitive(right);

  if (typeof leftPrimitive === typeof rightPrimitive) {
    return leftPrimitive === rightPrimitive;
  }

  return (
    toComparableNumber(leftPrimitive) === toComparableNumber(rightPrimitive)
  );
};
