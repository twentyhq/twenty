import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/agent-chat-thread-access/constants/agent-chat-thread-child-object-universal-identifiers.constant';
import { buildAgentChatThreadObjectRecordsPermissions } from 'src/engine/permissions/agent-chat-thread-access/utils/build-agent-chat-thread-object-records-permissions.util';
import { type WorkspaceMemberIndividualRolePrincipal } from 'src/engine/permissions/workspace-member-individual-role/types/workspace-member-individual-role.type';
import { getWorkspaceMemberIndividualRoleUniversalIdentifier } from 'src/engine/permissions/workspace-member-individual-role/utils/get-workspace-member-individual-role-universal-identifier.util';

const buildNoAccessObjects = (
  objectUniversalIdentifiers: string[],
): ObjectRecordsPermissionsManifest[] =>
  objectUniversalIdentifiers.map((objectUniversalIdentifier) => ({
    objectUniversalIdentifier,
  }));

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
    return buildNoAccessObjects([
      STANDARD_OBJECTS.agentChatThread.universalIdentifier,
      STANDARD_OBJECTS.agentChatThreadParticipant.universalIdentifier,
      ...AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS,
    ]);
  }

  return [
    ...buildAgentChatThreadObjectRecordsPermissions({
      roleUniversalIdentifier:
        getWorkspaceMemberIndividualRoleUniversalIdentifier({ principal }),
      accessibleChannelIds,
      isHeldByWorkspaceMember: principal.type === 'userWorkspace',
    }),
    ...buildNoAccessObjects(
      AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS,
    ),
  ];
};
