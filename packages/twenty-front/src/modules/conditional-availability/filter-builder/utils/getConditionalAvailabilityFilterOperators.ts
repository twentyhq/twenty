import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { type ConditionalAvailabilityFilterOperator } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterOperator';
import { findConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/utils/findConditionalAvailabilityFilterField';
import { getConditionalAvailabilityFilterVariableOperators } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterVariableOperators';

export const getConditionalAvailabilityFilterOperators = ({
  filterFields,
  filter,
}: {
  filterFields: ConditionalAvailabilityFilterField[];
  filter: Pick<ConditionalAvailabilityFilter, 'variable' | 'field'>;
}): ConditionalAvailabilityFilterOperator[] =>
  findConditionalAvailabilityFilterField({ filterFields, filter })?.operators ??
  getConditionalAvailabilityFilterVariableOperators({
    variable: filter.variable,
  });
