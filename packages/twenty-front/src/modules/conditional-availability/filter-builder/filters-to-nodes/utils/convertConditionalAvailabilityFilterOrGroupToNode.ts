import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { type ConditionalAvailabilityFilterGroup } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterGroup';
import { getConditionalAvailabilityFilterComparisonOperator } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterComparisonOperator';
import { getConditionalAvailabilityFilterVariablePath } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterVariablePath';
import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import {
  type ConditionalEvaluationNode,
  joinConditionalEvaluationNodes,
} from 'twenty-shared/conditional-evaluation';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

export const convertConditionalAvailabilityFilterOrGroupToNode = ({
  filterOrGroup,
}: {
  filterOrGroup:
    | ConditionalAvailabilityFilter
    | ConditionalAvailabilityFilterGroup;
}): ConditionalEvaluationNode | null => {
  if (filterOrGroup.type === 'filterGroup') {
    const childNodes = filterOrGroup.children
      .map((child) =>
        convertConditionalAvailabilityFilterOrGroupToNode({
          filterOrGroup: child,
        }),
      )
      .filter(isDefined);

    return isNonEmptyArray(childNodes)
      ? joinConditionalEvaluationNodes({
          nodes: childNodes,
          logicalOperator: filterOrGroup.logicalOperator,
        })
      : null;
  }

  const { variable, field, operator, values } = filterOrGroup;

  const variablePath = getConditionalAvailabilityFilterVariablePath({
    variable,
  });
  const variableOrFieldNode: ConditionalEvaluationNode | undefined =
    variable === 'currentRecord'
      ? field
      : { type: 'VARIABLE', path: variablePath };

  if (!isNonEmptyArray(values) || !isDefined(variableOrFieldNode)) {
    return null;
  }

  const comparisonOperator = getConditionalAvailabilityFilterComparisonOperator(
    { operator },
  );
  const currentWorkspaceMemberNode: ConditionalEvaluationNode = {
    type: 'VARIABLE',
    path: getConditionalAvailabilityFilterVariablePath({
      variable: 'currentWorkspaceMember',
    }),
  };

  return joinConditionalEvaluationNodes({
    nodes: values.map((value) => ({
      type: 'COMPARISON',
      operator: comparisonOperator,
      left: variableOrFieldNode,
      right:
        variable === 'currentRecord' &&
        value === CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID
          ? currentWorkspaceMemberNode
          : { type: 'LITERAL', value },
    })),
    logicalOperator:
      comparisonOperator === 'EQUAL'
        ? doNotTranslate('OR')
        : doNotTranslate('AND'),
  });
};
