import { type StepFilter } from 'twenty-shared/types';
import { isDefined, isPlainObject, resolveInput } from 'twenty-shared/utils';

import { resolveFilterValueAndOperand } from 'src/modules/workflow/workflow-executor/utils/resolve-filter-value-and-operand.util';

const resolveLeftOperand = (
  stepFilter: StepFilter,
  context: Record<string, unknown>,
) => {
  const value = resolveInput(stepFilter.stepOutputKey, context);
  const subFieldName = stepFilter.compositeFieldSubFieldName;

  // The key may point at the composite field itself rather than at the sub-field it names
  return isDefined(subFieldName) &&
    isPlainObject(value) &&
    subFieldName in value
    ? value[subFieldName]
    : value;
};

export const resolveStepFilters = ({
  stepFilters,
  context,
}: {
  stepFilters: StepFilter[];
  context: Record<string, unknown>;
}) =>
  stepFilters.map((stepFilter) => {
    const { value: rightOperand, operand } = resolveFilterValueAndOperand({
      value: stepFilter.value,
      operand: stepFilter.operand,
      context,
    });

    return {
      ...stepFilter,
      operand,
      rightOperand,
      leftOperand: resolveLeftOperand(stepFilter, context),
    };
  });
