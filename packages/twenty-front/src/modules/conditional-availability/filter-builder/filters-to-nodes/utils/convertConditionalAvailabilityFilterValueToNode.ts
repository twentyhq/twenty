import { getConditionalAvailabilityFilterVariablePath } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterVariablePath';
import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import {
  type ExpressionFieldNode,
  type ExpressionLiteralNode,
} from 'twenty-shared/expression';
import { isDefined } from 'twenty-shared/utils';

export const convertConditionalAvailabilityFilterValueToNode = ({
  field,
  value,
}: {
  field: ExpressionFieldNode | undefined;
  value: ExpressionLiteralNode['value'];
}): ConditionalEvaluationNode => {
  const isCurrentWorkspaceMember =
    isDefined(field?.relationFieldUniversalIdentifier) &&
    value === CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID;

  if (isCurrentWorkspaceMember) {
    return {
      type: 'VARIABLE',
      path: getConditionalAvailabilityFilterVariablePath({
        variable: 'currentWorkspaceMember',
      }),
    };
  }

  return { type: 'LITERAL', value };
};
