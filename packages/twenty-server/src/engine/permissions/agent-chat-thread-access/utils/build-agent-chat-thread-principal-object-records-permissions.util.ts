import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { buildAgentChatThreadObjectRecordsPermissions } from 'src/engine/permissions/agent-chat-thread-access/utils/build-agent-chat-thread-object-records-permissions.util';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/principal-base-access-role/types/principal-base-access-role.type';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';

const findAccessibleChannelIds = ({
  principal,
  agentChatChannelIdsByUserWorkspaceId,
  agentChatChannelIdsByApplicationRoleId,
  allAgentChatChannelIds,
}: {
  principal: BaseAccessRolePrincipal;
  agentChatChannelIdsByUserWorkspaceId: Map<string, string[]>;
  agentChatChannelIdsByApplicationRoleId: Map<string, string[]>;
  allAgentChatChannelIds: string[];
}): string[] | undefined => {
  switch (principal.type) {
    case 'userWorkspace':
      return agentChatChannelIdsByUserWorkspaceId.get(
        principal.userWorkspaceId,
      );
    case 'application':
      return agentChatChannelIdsByApplicationRoleId.get(principal.roleId);
    case 'apiKeys':
      return allAgentChatChannelIds;
    default:
      return assertUnreachable(principal);
  }
};

export const buildAgentChatThreadPrincipalObjectRecordsPermissions = ({
  principal,
  agentChatChannelIdsByUserWorkspaceId,
  agentChatChannelIdsByApplicationRoleId,
  allAgentChatChannelIds,
}: {
  principal: BaseAccessRolePrincipal;
  agentChatChannelIdsByUserWorkspaceId: Map<string, string[]>;
  agentChatChannelIdsByApplicationRoleId: Map<string, string[]>;
  allAgentChatChannelIds: string[];
}): ObjectRecordsPermissionsManifest[] => {
  const accessibleChannelIds = findAccessibleChannelIds({
    principal,
    agentChatChannelIdsByUserWorkspaceId,
    agentChatChannelIdsByApplicationRoleId,
    allAgentChatChannelIds,
  });

  if (!isDefined(accessibleChannelIds)) {
    return [];
  }

  return buildAgentChatThreadObjectRecordsPermissions({
    roleUniversalIdentifier: getPrincipalBaseAccessRoleUniversalIdentifier({
      principal,
    }),
    accessibleChannelIds,
    isHeldByWorkspaceMember: principal.type === 'userWorkspace',
  });
};
