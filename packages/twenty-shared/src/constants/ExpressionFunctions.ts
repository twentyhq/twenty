import { isNonEmptyString, isNumber, isString } from '@sniptt/guards';

import { addToExpressionDate } from '@/utils/expression-date/addToExpressionDate';
import { computeExpressionDateDifference } from '@/utils/expression-date/computeExpressionDateDifference';
import { reduceExpressionNumbers } from '@/utils/expression/reduceExpressionNumbers';
import { roundExpressionNumber } from '@/utils/expression/roundExpressionNumber';
import { getExpressionDatePart } from '@/utils/expression-date/getExpressionDatePart';
import { truncateExpressionDate } from '@/utils/expression-date/truncateExpressionDate';
import { areExpressionValuesLooselyEqual } from '@/utils/expression/areExpressionValuesLooselyEqual';
import { isExpressionDateInRelativeRange } from '@/utils/expression/isExpressionDateInRelativeRange';
import { isExpressionJsonIncludingText } from '@/utils/expression/isExpressionJsonIncludingText';
import { isExpressionValueDefined } from '@/utils/expression/isExpressionValueDefined';
import { isExpressionValueEmpty } from '@/utils/expression/isExpressionValueEmpty';

export const EXPRESSION_FUNCTIONS = {
  isDefined: {
    minimumArgumentCount: 1,
    maximumArgumentCount: 1,
    signature: 'isDefined(value)',
    evaluate: isExpressionValueDefined,
  },
  isEmpty: {
    minimumArgumentCount: 1,
    maximumArgumentCount: 1,
    signature: 'isEmpty(value)',
    evaluate: isExpressionValueEmpty,
  },
  isNonEmptyString: {
    minimumArgumentCount: 1,
    maximumArgumentCount: 1,
    signature: 'isNonEmptyString(value)',
    evaluate: (value: unknown) => isNonEmptyString(value),
  },
  includes: {
    minimumArgumentCount: 2,
    maximumArgumentCount: 2,
    signature: 'includes(listOrText, value)',
    evaluate: (container: unknown, value: unknown) =>
      Array.isArray(container)
        ? container.includes(value)
        : isString(container) && isString(value) && container.includes(value),
  },
  arrayLength: {
    minimumArgumentCount: 1,
    maximumArgumentCount: 1,
    signature: 'arrayLength(list)',
    evaluate: (value: unknown) => (Array.isArray(value) ? value.length : 0),
  },
  dateDiff: {
    minimumArgumentCount: 3,
    maximumArgumentCount: 3,
    signature: 'dateDiff(from, to, unit)',
    evaluate: computeExpressionDateDifference,
  },
  dateAdd: {
    minimumArgumentCount: 3,
    maximumArgumentCount: 3,
    signature: 'dateAdd(date, amount, unit)',
    evaluate: addToExpressionDate,
  },
  dateTrunc: {
    minimumArgumentCount: 2,
    maximumArgumentCount: 2,
    signature: 'dateTrunc(date, unit)',
    evaluate: truncateExpressionDate,
  },
  datePart: {
    minimumArgumentCount: 2,
    maximumArgumentCount: 2,
    signature: 'datePart(date, part)',
    evaluate: getExpressionDatePart,
  },
  if: {
    minimumArgumentCount: 3,
    maximumArgumentCount: 3,
    signature: 'if(condition, valueIfTrue, valueIfFalse)',
    evaluate: (
      condition: unknown,
      valueIfTrue: unknown,
      valueIfFalse: unknown,
    ) => (condition === true ? valueIfTrue : valueIfFalse),
  },
  coalesce: {
    minimumArgumentCount: 1,
    maximumArgumentCount: Infinity,
    signature: 'coalesce(value, ...fallbacks)',
    evaluate: (...values: unknown[]) =>
      values.find(isExpressionValueDefined) ?? null,
  },
  concat: {
    minimumArgumentCount: 1,
    maximumArgumentCount: Infinity,
    signature: 'concat(value, ...values)',
    evaluate: (...values: unknown[]) =>
      values.filter(isExpressionValueDefined).join(''),
  },
  lower: {
    minimumArgumentCount: 1,
    maximumArgumentCount: 1,
    signature: 'lower(text)',
    evaluate: (text: unknown) => (isString(text) ? text.toLowerCase() : null),
  },
  upper: {
    minimumArgumentCount: 1,
    maximumArgumentCount: 1,
    signature: 'upper(text)',
    evaluate: (text: unknown) => (isString(text) ? text.toUpperCase() : null),
  },
  min: {
    minimumArgumentCount: 1,
    maximumArgumentCount: Infinity,
    signature: 'min(number, ...numbers)',
    evaluate: (...values: unknown[]) =>
      reduceExpressionNumbers({ values, reduce: Math.min }),
  },
  max: {
    minimumArgumentCount: 1,
    maximumArgumentCount: Infinity,
    signature: 'max(number, ...numbers)',
    evaluate: (...values: unknown[]) =>
      reduceExpressionNumbers({ values, reduce: Math.max }),
  },
  roundTo: {
    minimumArgumentCount: 2,
    maximumArgumentCount: 2,
    signature: 'roundTo(number, decimals)',
    evaluate: (value: unknown, decimals: unknown) =>
      isNumber(value) && isNumber(decimals)
        ? roundExpressionNumber({
            value,
            decimals: Math.min(Math.max(Math.trunc(decimals), 0), 20),
          })
        : null,
  },
  isInRelativeDateRange: {
    minimumArgumentCount: 4,
    maximumArgumentCount: 5,
    signature:
      'isInRelativeDateRange(date, direction, amount, unit, firstDayOfWeek)',
    evaluate: isExpressionDateInRelativeRange,
  },
  jsonIncludes: {
    minimumArgumentCount: 2,
    maximumArgumentCount: 2,
    signature: 'jsonIncludes(value, text)',
    evaluate: isExpressionJsonIncludingText,
  },
  looseEquals: {
    minimumArgumentCount: 2,
    maximumArgumentCount: 2,
    signature: 'looseEquals(left, right)',
    evaluate: areExpressionValuesLooselyEqual,
  },
} as const;
