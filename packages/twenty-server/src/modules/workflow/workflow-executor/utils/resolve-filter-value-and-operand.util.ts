import {
  type ViewFilterOperand,
  type ViewFilterOperandDeprecated,
} from 'twenty-shared/types';
import { isVariableReference, resolveInput } from 'twenty-shared/utils';
import { STEP_FILTER_EMPTINESS_OPERAND_BY_OPERAND } from 'twenty-shared/workflow';

export const resolveFilterValueAndOperand = ({
  value,
  operand,
  context,
}: {
  value: unknown;
  operand: ViewFilterOperand | ViewFilterOperandDeprecated;
  context: Record<string, unknown>;
}): {
  value: unknown;
  operand: ViewFilterOperand | ViewFilterOperandDeprecated;
} => {
  const resolvedValue = resolveInput(value, context);

  if (!isVariableReference(value) || resolvedValue !== null) {
    return { value: resolvedValue, operand };
  }

  return {
    value: resolvedValue,
    operand:
      STEP_FILTER_EMPTINESS_OPERAND_BY_OPERAND[operand as ViewFilterOperand] ??
      operand,
  };
};
