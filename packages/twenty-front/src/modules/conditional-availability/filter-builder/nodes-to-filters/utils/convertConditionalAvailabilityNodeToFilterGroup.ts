import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { type ConditionalAvailabilityFilterGroup } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterGroup';
import { convertConditionalAvailabilityFilterOrGroupToNode } from '@/conditional-availability/filter-builder/filters-to-nodes/utils/convertConditionalAvailabilityFilterOrGroupToNode';
import { convertConditionalAvailabilityNodeToFilterOrGroup } from '@/conditional-availability/filter-builder/nodes-to-filters/utils/convertConditionalAvailabilityNodeToFilterOrGroup';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const convertConditionalAvailabilityNodeToFilterGroup = ({
  node,
  filterFields,
}: {
  node: ConditionalEvaluationNode;
  filterFields: ConditionalAvailabilityFilterField[];
}): ConditionalAvailabilityFilterGroup | null => {
  const filterOrGroup = convertConditionalAvailabilityNodeToFilterOrGroup({
    node,
    filterFields,
  });

  if (!isDefined(filterOrGroup)) {
    return null;
  }

  const filterGroupAroundSingleFilter: ConditionalAvailabilityFilterGroup = {
    type: 'filterGroup',
    id: v4(),
    logicalOperator: doNotTranslate('AND'),
    children: [filterOrGroup],
  };
  const filterGroup =
    filterOrGroup.type === 'filterGroup'
      ? filterOrGroup
      : filterGroupAroundSingleFilter;

  const hasFilterGroupInsideFilterGroup = filterGroup.children.some(
    (child) =>
      child.type === 'filterGroup' &&
      child.children.some((grandchild) => grandchild.type === 'filterGroup'),
  );

  const isStoredNodeWrittenBackUnchanged = isDeeplyEqual(
    convertConditionalAvailabilityFilterOrGroupToNode({
      filterOrGroup: filterGroup,
    }),
    node,
  );

  return !hasFilterGroupInsideFilterGroup && isStoredNodeWrittenBackUnchanged
    ? filterGroup
    : null;
};
