import { type PageLayoutFilterType } from '@/types/PageLayoutFilterType';
import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { FILTER_OPERANDS_MAP } from '@/utils/filter/utils/filterOperandsMap';

// Dashboards offer no relative dates, and a select's "No value" option covers empty.
const EXCLUDED_OPERANDS_BY_PAGE_LAYOUT_FILTER_TYPE: Record<
  PageLayoutFilterType,
  readonly ViewFilterOperand[]
> = {
  DATE: [ViewFilterOperand.IS_RELATIVE],
  SELECT: [ViewFilterOperand.IS_EMPTY, ViewFilterOperand.IS_NOT_EMPTY],
  RELATION: [],
  NUMBER: [
    ViewFilterOperand.IS_NOT,
    ViewFilterOperand.IS_EMPTY,
    ViewFilterOperand.IS_NOT_EMPTY,
  ],
  TEXT: [
    ViewFilterOperand.DOES_NOT_CONTAIN,
    ViewFilterOperand.IS,
    ViewFilterOperand.IS_NOT,
    ViewFilterOperand.IS_EMPTY,
    ViewFilterOperand.IS_NOT_EMPTY,
  ],
  BOOLEAN: [],
};

export const getPageLayoutFilterOperands = (
  type: PageLayoutFilterType,
): ViewFilterOperand[] =>
  FILTER_OPERANDS_MAP[type].filter(
    (operand) =>
      !EXCLUDED_OPERANDS_BY_PAGE_LAYOUT_FILTER_TYPE[type].includes(operand),
  );
