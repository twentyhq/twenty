import { type ConditionalAvailabilityFilterOperator } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterOperator';
import { ViewFilterOperand } from 'twenty-shared/types';

export const convertViewFilterOperandToConditionalAvailabilityFilterOperator =
  ({
    viewFilterOperand,
  }: {
    viewFilterOperand: ViewFilterOperand;
  }): ConditionalAvailabilityFilterOperator | null => {
    switch (viewFilterOperand) {
      case ViewFilterOperand.IS:
        return 'is';
      case ViewFilterOperand.IS_NOT:
        return 'isNot';
      case ViewFilterOperand.GREATER_THAN_OR_EQUAL:
        return 'greaterThanOrEqual';
      case ViewFilterOperand.LESS_THAN_OR_EQUAL:
        return 'lessThanOrEqual';
      default:
        return null;
    }
  };
