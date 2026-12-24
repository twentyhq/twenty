import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

import { CONDITIONAL_AVAILABILITY_FILTER_VARIABLES } from '@/conditional-availability/filter-builder/constants/ConditionalAvailabilityFilterVariables';
import { getConditionalAvailabilityFilterVariablePath } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterVariablePath';
import { type RoleVisibilityOtherTest } from '@/settings/roles/role-permissions/visibility/types/RoleVisibilityOtherTest';

export const getRoleVisibilityOtherTest = (
  node: ConditionalEvaluationNode,
): RoleVisibilityOtherTest | null => {
  if (node.type === 'FIELD') {
    return {
      type: 'recordField',
      fieldUniversalIdentifier:
        node.relationFieldUniversalIdentifier ?? node.fieldUniversalIdentifier,
    };
  }

  if (node.type !== 'VARIABLE') {
    return null;
  }

  const variable = CONDITIONAL_AVAILABILITY_FILTER_VARIABLES.find(
    (candidate) =>
      getConditionalAvailabilityFilterVariablePath({ variable: candidate }) ===
      node.path,
  );

  switch (variable) {
    case 'currentRole':
      return null;
    case 'device':
      return { type: 'device' };
    case 'currentWorkspaceMember':
      return { type: 'workspaceMember' };
    default:
      return { type: 'other' };
  }
};
