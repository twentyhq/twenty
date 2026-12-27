import { ViewFilterOperand } from '@/types/ViewFilterOperand';

// A filter compared to a variable that holds nothing asks whether its own value is empty
export const STEP_FILTER_EMPTINESS_OPERAND_BY_OPERAND: Partial<
  Record<ViewFilterOperand, ViewFilterOperand>
> = {
  [ViewFilterOperand.IS]: ViewFilterOperand.IS_EMPTY,
  [ViewFilterOperand.IS_NOT]: ViewFilterOperand.IS_NOT_EMPTY,
  [ViewFilterOperand.CONTAINS]: ViewFilterOperand.IS_EMPTY,
  [ViewFilterOperand.DOES_NOT_CONTAIN]: ViewFilterOperand.IS_NOT_EMPTY,
};
