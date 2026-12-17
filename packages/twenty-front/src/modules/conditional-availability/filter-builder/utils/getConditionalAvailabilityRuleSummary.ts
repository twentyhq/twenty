import { convertConditionalAvailabilityNodeToFilterGroup } from '@/conditional-availability/filter-builder/nodes-to-filters/utils/convertConditionalAvailabilityNodeToFilterGroup';
import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { type ConditionalAvailabilityFilterGroup } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterGroup';
import { type ConditionalAvailabilityFilterOperator } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterOperator';
import { findConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/utils/findConditionalAvailabilityFilterField';
import { getConditionalAvailabilityFilterOperatorLabel } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterOperatorLabel';
import { t } from '@lingui/core/macro';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

const getFilters = (
  filterGroup: ConditionalAvailabilityFilterGroup,
): ConditionalAvailabilityFilter[] =>
  filterGroup.children.flatMap((child) =>
    child.type === 'filterGroup' ? getFilters(child) : [child],
  );

const getSingleValueOperator = (
  operator: ConditionalAvailabilityFilterOperator,
): ConditionalAvailabilityFilterOperator => {
  if (operator === 'isAnyOf') {
    return 'is';
  }

  if (operator === 'isNoneOf') {
    return 'isNot';
  }

  return operator;
};

export const getConditionalAvailabilityRuleSummary = ({
  conditionalAvailability,
  filterFields,
}: {
  conditionalAvailability: ConditionalEvaluationNode;
  filterFields: ConditionalAvailabilityFilterField[];
}): string => {
  const filterGroup = convertConditionalAvailabilityNodeToFilterGroup({
    node: conditionalAvailability,
    filterFields,
  });

  const [firstFilter, ...otherFilters] = isDefined(filterGroup)
    ? getFilters(filterGroup)
    : [];

  const firstFilterField = isDefined(firstFilter)
    ? findConditionalAvailabilityFilterField({
        filterFields,
        filter: firstFilter,
      })
    : undefined;

  if (
    !isDefined(firstFilter) ||
    !isDefined(firstFilterField) ||
    !isNonEmptyArray(firstFilter.values)
  ) {
    return t`Custom rule`;
  }

  const fieldLabel = firstFilterField.label;
  const valueLabels = firstFilter.values.map(
    (value) =>
      firstFilterField.options.find((option) => option.value === value)?.label,
  );
  const operatorLabel = getConditionalAvailabilityFilterOperatorLabel({
    operator:
      firstFilter.values.length === 1
        ? getSingleValueOperator(firstFilter.operator)
        : firstFilter.operator,
  }).toLowerCase();
  const firstFilterSummary = valueLabels.every(isDefined)
    ? `${fieldLabel} ${operatorLabel} ${valueLabels.join(', ')}`
    : t`Rule on ${fieldLabel}`;
  const otherFiltersCount = otherFilters.length;

  return otherFiltersCount === 0
    ? firstFilterSummary
    : t`${firstFilterSummary} and ${otherFiltersCount} more`;
};
