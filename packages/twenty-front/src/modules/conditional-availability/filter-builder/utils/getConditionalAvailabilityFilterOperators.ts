import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { type ConditionalAvailabilityFilterOperator } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterOperator';
import { convertViewFilterOperandToConditionalAvailabilityFilterOperator } from '@/conditional-availability/filter-builder/utils/convertViewFilterOperandToConditionalAvailabilityFilterOperator';
import { findConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/utils/findConditionalAvailabilityFilterField';
import { getConditionalAvailabilityFilterVariableOperators } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterVariableOperators';
import {
  getFilterOperandsForFilterableFieldType,
  getFilterTypeFromFieldType,
  isDefined,
} from 'twenty-shared/utils';

export const getConditionalAvailabilityFilterOperators = ({
  filterFields,
  filter,
}: {
  filterFields: ConditionalAvailabilityFilterField[];
  filter: Pick<ConditionalAvailabilityFilter, 'variable' | 'field'>;
}): ConditionalAvailabilityFilterOperator[] => {
  const fieldType = findConditionalAvailabilityFilterField({
    filterFields,
    filter,
  })?.fieldType;

  if (!isDefined(fieldType)) {
    return getConditionalAvailabilityFilterVariableOperators({
      variable: filter.variable,
    });
  }

  return getFilterOperandsForFilterableFieldType({
    filterType: getFilterTypeFromFieldType(fieldType),
  })
    .map((viewFilterOperand) =>
      convertViewFilterOperandToConditionalAvailabilityFilterOperator({
        viewFilterOperand,
      }),
    )
    .filter(isDefined);
};
