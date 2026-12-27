import { STEP_FILTER_EMPTINESS_OPERAND_BY_OPERAND } from 'twenty-shared/constants';
import { type ViewFilterOperand } from 'twenty-shared/types';
import { isVariableReference, resolveInput } from 'twenty-shared/utils';

export const resolveFilterValueAndOperand = ({
  value,
  operand,
  context,
}: {
  value: unknown;
  operand: ViewFilterOperand;
  context: Record<string, unknown>;
}): { value: unknown; operand: ViewFilterOperand } => {
  const resolvedValue = resolveInput(value, context);

  if (!isVariableReference(value) || resolvedValue !== null) {
    return { value: resolvedValue, operand };
  }

  return {
    value: resolvedValue,
    operand: STEP_FILTER_EMPTINESS_OPERAND_BY_OPERAND[operand] ?? operand,
  };
};
