import { type PageLayoutFilterType } from '@/types/PageLayoutFilterType';
import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { FILTER_OPERANDS_MAP } from '@/utils/filter/utils/filterOperandsMap';

const EMPTY_CHECK_OPERANDS = [
  ViewFilterOperand.IS_EMPTY,
  ViewFilterOperand.IS_NOT_EMPTY,
] as const;

// Dashboards offer no relative dates. A select's "No value" option covers empty; the design doc gives relations is / is not only.
const EXCLUDED_OPERANDS_BY_PAGE_LAYOUT_FILTER_TYPE: Record<
  PageLayoutFilterType,
  readonly ViewFilterOperand[]
> = {
  DATE: [ViewFilterOperand.IS_RELATIVE],
  SELECT: EMPTY_CHECK_OPERANDS,
  RELATION: EMPTY_CHECK_OPERANDS,
};

export const getPageLayoutFilterOperands = (
  type: PageLayoutFilterType,
): ViewFilterOperand[] =>
  FILTER_OPERANDS_MAP[type].filter(
    (operand) =>
      !EXCLUDED_OPERANDS_BY_PAGE_LAYOUT_FILTER_TYPE[type].includes(operand),
  );
