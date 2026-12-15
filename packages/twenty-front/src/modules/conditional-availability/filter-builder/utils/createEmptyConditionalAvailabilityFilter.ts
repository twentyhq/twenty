import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { type ConditionalAvailabilityFilterVariable } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterVariable';
import { getConditionalAvailabilityFilterVariableOperators } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterVariableOperators';
import { type ExpressionFieldNode } from 'twenty-shared/expression';
import { v4 } from 'uuid';

export const createEmptyConditionalAvailabilityFilter = ({
  variable,
  field,
}: {
  variable: ConditionalAvailabilityFilterVariable;
  field?: ExpressionFieldNode;
}): ConditionalAvailabilityFilter => {
  const [defaultOperator] = getConditionalAvailabilityFilterVariableOperators({
    variable,
  });

  return {
    type: 'filter',
    id: v4(),
    variable,
    field,
    operator: defaultOperator,
    values: [],
  };
};
