import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { type ConditionalAvailabilityFilterGroup } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterGroup';
import { convertConditionalAvailabilityComparisonNodeToFilter } from '@/conditional-availability/filter-builder/nodes-to-filters/utils/convertConditionalAvailabilityComparisonNodeToFilter';
import { mergeConditionalAvailabilityFilters } from '@/conditional-availability/filter-builder/nodes-to-filters/utils/mergeConditionalAvailabilityFilters';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';

export const convertConditionalAvailabilityNodeToFilterOrGroup = ({
  node,
  filterFields,
}: {
  node: ConditionalEvaluationNode;
  filterFields: ConditionalAvailabilityFilterField[];
}):
  | ConditionalAvailabilityFilter
  | ConditionalAvailabilityFilterGroup
  | null => {
  if (node.type !== 'GROUP') {
    return convertConditionalAvailabilityComparisonNodeToFilter({
      node,
      filterFields,
    });
  }

  const { logicalOperator } = node;

  const filtersOrGroups = node.children.map((childNode) =>
    convertConditionalAvailabilityNodeToFilterOrGroup({
      node: childNode,
      filterFields,
    }),
  );

  if (!filtersOrGroups.every(isDefined)) {
    return null;
  }

  const children = filtersOrGroups.reduce<
    (ConditionalAvailabilityFilter | ConditionalAvailabilityFilterGroup)[]
  >((previousFiltersOrGroups, filterOrGroup) => {
    const mergedFilter = mergeConditionalAvailabilityFilters({
      previousFilterOrGroup: previousFiltersOrGroups.at(-1),
      filterOrGroup,
      logicalOperator,
      filterFields,
    });

    return isDefined(mergedFilter)
      ? [...previousFiltersOrGroups.slice(0, -1), mergedFilter]
      : [...previousFiltersOrGroups, filterOrGroup];
  }, []);

  const [onlyChild, ...otherChildren] = children;

  if (!isDefined(onlyChild)) {
    return null;
  }

  return isNonEmptyArray(otherChildren)
    ? { type: 'filterGroup', id: v4(), logicalOperator, children }
    : onlyChild;
};
