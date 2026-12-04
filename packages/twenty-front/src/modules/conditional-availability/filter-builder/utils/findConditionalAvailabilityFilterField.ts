import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const findConditionalAvailabilityFilterField = ({
  filterFields,
  filter,
}: {
  filterFields: ConditionalAvailabilityFilterField[];
  filter: Pick<ConditionalAvailabilityFilter, 'variable' | 'field'>;
}): ConditionalAvailabilityFilterField | undefined =>
  filterFields.find(
    (filterField) =>
      filterField.variable === filter.variable &&
      isDeeplyEqual(filterField.field, filter.field),
  );
