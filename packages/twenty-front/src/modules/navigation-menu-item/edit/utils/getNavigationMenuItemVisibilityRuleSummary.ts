import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { type ConditionalAvailabilityFilterGroup } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterGroup';
import { findConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/utils/findConditionalAvailabilityFilterField';
import { getConditionalAvailabilityFilterOperatorLabel } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterOperatorLabel';
import { isDefined } from 'twenty-shared/utils';

export const getNavigationMenuItemVisibilityRuleSummary = ({
  filterGroup,
  filterFields,
}: {
  filterGroup: ConditionalAvailabilityFilterGroup;
  filterFields: ConditionalAvailabilityFilterField[];
}): string | undefined => {
  if (filterGroup.children.length !== 1) {
    return undefined;
  }

  const [filter] = filterGroup.children;

  if (filter.type !== 'filter') {
    return undefined;
  }

  const filterField = findConditionalAvailabilityFilterField({
    filterFields,
    filter,
  });

  if (!isDefined(filterField)) {
    return undefined;
  }

  const valueLabels = filter.values.map(
    (value) =>
      filterField.options.find((option) => option.value === value)?.label ??
      String(value),
  );
  const operatorLabel = getConditionalAvailabilityFilterOperatorLabel({
    operator: filter.operator,
  }).toLowerCase();

  return `${filterField.label} ${operatorLabel} ${valueLabels.join(', ')}`;
};
