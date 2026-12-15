import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { type ConditionalAvailabilityFilterOperator } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterOperator';
import { findConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/utils/findConditionalAvailabilityFilterField';
import { getConditionalAvailabilityFilterVariableOperators } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterVariableOperators';
import { FieldMetadataType } from 'twenty-shared/types';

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

  switch (fieldType) {
    case FieldMetadataType.TEXT:
      return ['is', 'isNot'];
    case FieldMetadataType.BOOLEAN:
    case FieldMetadataType.DATE:
      return ['is'];
    case FieldMetadataType.NUMBER:
    case FieldMetadataType.CURRENCY:
      return ['is', 'isNot', 'greaterThanOrEqual', 'lessThanOrEqual'];
    default:
      return getConditionalAvailabilityFilterVariableOperators({
        variable: filter.variable,
      });
  }
};
