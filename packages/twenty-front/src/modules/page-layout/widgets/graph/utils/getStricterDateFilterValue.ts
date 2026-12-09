import { Temporal } from 'temporal-polyfill';
import { ViewFilterOperand } from 'twenty-shared/types';
import {
  isDefined,
  plainDateOrInstantFilterValueSchema,
} from 'twenty-shared/utils';

const compareDateFilterValues = ({
  valueA,
  valueB,
}: {
  valueA: string;
  valueB: string;
}) => {
  const dateA = plainDateOrInstantFilterValueSchema.safeParse(valueA).data;
  const dateB = plainDateOrInstantFilterValueSchema.safeParse(valueB).data;

  if (dateA instanceof Temporal.Instant && dateB instanceof Temporal.Instant) {
    return Temporal.Instant.compare(dateA, dateB);
  }

  if (
    dateA instanceof Temporal.PlainDate &&
    dateB instanceof Temporal.PlainDate
  ) {
    return Temporal.PlainDate.compare(dateA, dateB);
  }

  return undefined;
};

export const getStricterDateFilterValue = ({
  operand,
  currentValue,
  nextValue,
}: {
  operand: ViewFilterOperand;
  currentValue: string;
  nextValue: string;
}) => {
  const comparison = compareDateFilterValues({
    valueA: currentValue,
    valueB: nextValue,
  });

  if (!isDefined(comparison)) {
    return nextValue;
  }

  switch (operand) {
    case ViewFilterOperand.IS_AFTER:
      return comparison > 0 ? currentValue : nextValue;
    case ViewFilterOperand.IS_BEFORE:
      return comparison < 0 ? currentValue : nextValue;
    default:
      return nextValue;
  }
};
