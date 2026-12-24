import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

import { ROLE_IDENTITY_VARIABLE_PATH } from '@/settings/roles/role-permissions/visibility/constants/RoleIdentityVariablePath';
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

  if (node.type !== 'VARIABLE' || node.path === ROLE_IDENTITY_VARIABLE_PATH) {
    return null;
  }

  const [variableName] = node.path.split('.');

  switch (variableName) {
    case 'device':
      return { type: 'device' };
    case 'currentWorkspaceMember':
      return { type: 'workspaceMember' };
    default:
      return { type: 'other' };
  }
};
