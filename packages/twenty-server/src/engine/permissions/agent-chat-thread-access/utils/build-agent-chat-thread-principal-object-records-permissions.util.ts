import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { buildAgentChatThreadObjectRecordsPermissions } from 'src/engine/permissions/agent-chat-thread-access/utils/build-agent-chat-thread-object-records-permissions.util';
import { type WorkspaceMemberIndividualRolePrincipal } from 'src/engine/permissions/workspace-member-individual-role/types/workspace-member-individual-role.type';
import { getWorkspaceMemberIndividualRoleUniversalIdentifier } from 'src/engine/permissions/workspace-member-individual-role/utils/get-workspace-member-individual-role-universal-identifier.util';

export const buildAgentChatThreadPrincipalObjectRecordsPermissions = ({
  principal,
  agentChatChannelIdsByUserWorkspaceId,
  allAgentChatChannelIds,
}: {
  principal: WorkspaceMemberIndividualRolePrincipal;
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
    roleUniversalIdentifier:
      getWorkspaceMemberIndividualRoleUniversalIdentifier({ principal }),
    accessibleChannelIds,
    isHeldByWorkspaceMember: principal.type === 'userWorkspace',
  });
};
