import { useMutation } from '@apollo/client/react';

import { type ROLE_TARGET_CONFIG } from '@/settings/roles/role-assignment/constants/RoleTargetConfig';
import {
  AssignRoleToAgentDocument,
  AssignRoleToApiKeyDocument,
  UpdateWorkspaceMemberRoleDocument,
} from '~/generated-metadata/graphql';

type AssignRoleParams = {
  roleId: string;
  targetType: keyof typeof ROLE_TARGET_CONFIG;
  targetId: string;
  shouldRefetchRoles?: boolean;
};

export const useAssignRole = () => {
  const [assignRoleToWorkspaceMember] = useMutation(
    UpdateWorkspaceMemberRoleDocument,
  );
  const [assignRoleToAgent] = useMutation(AssignRoleToAgentDocument);
  const [assignRoleToApiKey] = useMutation(AssignRoleToApiKeyDocument);

  const assignRole = async ({
    roleId,
    targetType,
    targetId,
    shouldRefetchRoles = false,
  }: AssignRoleParams) => {
    const refetchOptions = shouldRefetchRoles
      ? { awaitRefetchQueries: true, refetchQueries: ['GetRoles'] }
      : {};

    switch (targetType) {
      case 'member': {
        const { data } = await assignRoleToWorkspaceMember({
          variables: { workspaceMemberId: targetId, roleId },
          ...refetchOptions,
        });

        return data?.updateWorkspaceMemberRole;
      }
      case 'agent':
        await assignRoleToAgent({
          variables: { agentId: targetId, roleId },
          ...refetchOptions,
        });

        return undefined;
      case 'apiKey':
        await assignRoleToApiKey({
          variables: { apiKeyId: targetId, roleId },
          ...refetchOptions,
        });

        return undefined;
    }
  };

  return { assignRole };
};
