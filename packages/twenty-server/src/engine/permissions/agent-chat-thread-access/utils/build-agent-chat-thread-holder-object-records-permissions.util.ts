import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/agent-chat-thread-access/constants/agent-chat-thread-child-object-universal-identifiers.constant';
import { buildAgentChatThreadObjectRecordsPermissions } from 'src/engine/permissions/agent-chat-thread-access/utils/build-agent-chat-thread-object-records-permissions.util';
import { type WorkspaceMemberIndividualRoleHolder } from 'src/engine/permissions/workspace-member-individual-role/types/workspace-member-individual-role.type';
import { getWorkspaceMemberIndividualRoleUniversalIdentifier } from 'src/engine/permissions/workspace-member-individual-role/utils/get-workspace-member-individual-role-universal-identifier.util';

const buildNoAccessObjects = (
  objectUniversalIdentifiers: string[],
): ObjectRecordsPermissionsManifest[] =>
  objectUniversalIdentifiers.map((objectUniversalIdentifier) => ({
    objectUniversalIdentifier,
  }));

export const buildAgentChatThreadHolderObjectRecordsPermissions = ({
  holder,
  agentChatChannelIdsByUserWorkspaceId,
}: {
  holder: WorkspaceMemberIndividualRoleHolder;
  agentChatChannelIdsByUserWorkspaceId: Map<string, string[]>;
}): ObjectRecordsPermissionsManifest[] => {
  // API keys keep their own role's chat access until role-wide chat access is revoked
  const accessibleChannelIds =
    holder.type === 'userWorkspace'
      ? agentChatChannelIdsByUserWorkspaceId.get(holder.userWorkspaceId)
      : undefined;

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
        getWorkspaceMemberIndividualRoleUniversalIdentifier({ holder }),
      accessibleChannelIds,
    }),
    // Children of a chat get no access of their own: they follow the chat
    ...buildNoAccessObjects(
      AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS,
    ),
  ];
};
