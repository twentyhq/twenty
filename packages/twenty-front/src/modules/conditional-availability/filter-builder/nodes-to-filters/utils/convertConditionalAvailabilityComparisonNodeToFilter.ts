import { CONDITIONAL_AVAILABILITY_FILTER_VARIABLES } from '@/conditional-availability/filter-builder/constants/ConditionalAvailabilityFilterVariables';
import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { getConditionalAvailabilityFilterComparisonOperator } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterComparisonOperator';
import { getConditionalAvailabilityFilterVariableOperators } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterVariableOperators';
import { getConditionalAvailabilityFilterVariablePath } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterVariablePath';
import { isConditionalAvailabilityFilterValueValid } from '@/conditional-availability/filter-builder/nodes-to-filters/utils/isConditionalAvailabilityFilterValueValid';
import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { isString } from '@sniptt/guards';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

export const convertConditionalAvailabilityComparisonNodeToFilter = ({
  node,
}: {
  node: ConditionalEvaluationNode;
}): ConditionalAvailabilityFilter | null => {
  if (node.type !== 'COMPARISON') {
    return null;
  }

  const {
    operator: comparisonOperator,
    left: variableOrFieldNode,
    right: valueNode,
  } = node;

  if (
    variableOrFieldNode.type !== 'VARIABLE' &&
    variableOrFieldNode.type !== 'FIELD'
  ) {
    return null;
  }

  const field =
    variableOrFieldNode.type === 'FIELD' ? variableOrFieldNode : undefined;
  const variablePath =
    variableOrFieldNode.type === 'FIELD'
      ? variableOrFieldNode.record
      : variableOrFieldNode.path;

  const variable = CONDITIONAL_AVAILABILITY_FILTER_VARIABLES.find(
    (candidateVariable) =>
      getConditionalAvailabilityFilterVariablePath({
        variable: candidateVariable,
      }) === variablePath,
  );

  const isCurrentWorkspaceMember =
    isDefined(field?.relationFieldUniversalIdentifier) &&
    valueNode.type === 'VARIABLE' &&
    valueNode.path ===
      getConditionalAvailabilityFilterVariablePath({
        variable: 'currentWorkspaceMember',
      });

  const literalValue =
    valueNode.type === 'LITERAL' ? valueNode.value : undefined;
  const value = isCurrentWorkspaceMember
    ? CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID
    : literalValue;

  if (
    !isDefined(variable) ||
    !isString(value) ||
    !isConditionalAvailabilityFilterValueValid({ variable, value })
  ) {
    return null;
  }

  const operator = getConditionalAvailabilityFilterVariableOperators({
    variable,
  }).find(
    (candidateOperator) =>
      getConditionalAvailabilityFilterComparisonOperator({
        operator: candidateOperator,
      }) === comparisonOperator,
  );

  if (!isDefined(operator)) {
    return null;
  }

  return {
    type: 'filter',
    id: v4(),
    variable,
    field,
    operator,
    values: [value],
  };
};
