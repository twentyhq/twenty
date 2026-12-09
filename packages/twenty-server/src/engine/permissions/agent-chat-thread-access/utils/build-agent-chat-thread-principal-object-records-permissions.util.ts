import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { buildAgentChatThreadObjectRecordsPermissions } from 'src/engine/permissions/agent-chat-thread-access/utils/build-agent-chat-thread-object-records-permissions.util';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/principal-base-access-role/types/principal-base-access-role.type';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';

export const buildAgentChatThreadPrincipalObjectRecordsPermissions = ({
  principal,
  agentChatChannelIdsByUserWorkspaceId,
  allAgentChatChannelIds,
}: {
  principal: BaseAccessRolePrincipal;
  agentChatChannelIdsByUserWorkspaceId: Map<string, string[]>;
  allAgentChatChannelIds: string[];
}): ObjectRecordsPermissionsManifest[] => {
  const accessibleChannelIds =
    principal.type === 'userWorkspace'
      ? agentChatChannelIdsByUserWorkspaceId.get(principal.userWorkspaceId)
      : allAgentChatChannelIds;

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
