import { ViewFilterOperand } from '@/types';

const EMPTY_OPERANDS = [
  ViewFilterOperand.IS_EMPTY,
  ViewFilterOperand.IS_NOT_EMPTY,
] as const;

const EQUALITY_OPERANDS = [
  ViewFilterOperand.IS,
  ViewFilterOperand.IS_NOT,
  ...EMPTY_OPERANDS,
] as const;

const NUMBER_OPERANDS = [
  ...EQUALITY_OPERANDS,
  ViewFilterOperand.GREATER_THAN_OR_EQUAL,
  ViewFilterOperand.LESS_THAN_OR_EQUAL,
] as const;

const TEXT_OPERANDS = [
  ...EQUALITY_OPERANDS,
  ViewFilterOperand.CONTAINS,
  ViewFilterOperand.DOES_NOT_CONTAIN,
] as const;

const DATE_OPERANDS = [
  ViewFilterOperand.IS,
  ViewFilterOperand.IS_BEFORE,
  ViewFilterOperand.IS_AFTER,
  ViewFilterOperand.IS_BETWEEN,
  ViewFilterOperand.IS_RELATIVE,
  ViewFilterOperand.IS_IN_PAST,
  ViewFilterOperand.IS_IN_FUTURE,
  ViewFilterOperand.IS_TODAY,
  ...EMPTY_OPERANDS,
] as const;

const DEFAULT_OPERANDS = [
  ...TEXT_OPERANDS,
  ViewFilterOperand.GREATER_THAN_OR_EQUAL,
  ViewFilterOperand.LESS_THAN_OR_EQUAL,
] as const;

const OPERANDS_BY_STEP_FILTER_TYPE: Record<
  string,
  readonly ViewFilterOperand[]
> = {
  NUMBER: NUMBER_OPERANDS,
  NUMERIC: NUMBER_OPERANDS,
  number: NUMBER_OPERANDS,
  RATING: NUMBER_OPERANDS,
  DATE: DATE_OPERANDS,
  DATE_TIME: DATE_OPERANDS,
  TEXT: TEXT_OPERANDS,
  MULTI_SELECT: TEXT_OPERANDS,
  FULL_NAME: TEXT_OPERANDS,
  EMAILS: TEXT_OPERANDS,
  PHONES: TEXT_OPERANDS,
  ADDRESS: TEXT_OPERANDS,
  LINKS: TEXT_OPERANDS,
  ARRAY: TEXT_OPERANDS,
  array: TEXT_OPERANDS,
  RAW_JSON: [
    ViewFilterOperand.CONTAINS,
    ViewFilterOperand.DOES_NOT_CONTAIN,
    ...EMPTY_OPERANDS,
  ],
  SELECT: EQUALITY_OPERANDS,
  UUID: EQUALITY_OPERANDS,
  RELATION: EQUALITY_OPERANDS,
  BOOLEAN: [ViewFilterOperand.IS],
  boolean: [ViewFilterOperand.IS],
};

// What the workflow filter evaluator can compare for each condition type; the server's evaluator spec keeps the two in step.
export const getStepFilterSupportedOperands = ({
  type,
  compositeFieldSubFieldName,
}: {
  type: string;
  compositeFieldSubFieldName?: string | null;
}): readonly ViewFilterOperand[] => {
  if (type === 'CURRENCY') {
    return compositeFieldSubFieldName === 'currencyCode'
      ? EQUALITY_OPERANDS
      : NUMBER_OPERANDS;
  }

  if (type === 'ACTOR') {
    return compositeFieldSubFieldName === 'source' ||
      compositeFieldSubFieldName === 'workspaceMemberId'
      ? EQUALITY_OPERANDS
      : TEXT_OPERANDS;
  }

  return OPERANDS_BY_STEP_FILTER_TYPE[type] ?? DEFAULT_OPERANDS;
};
