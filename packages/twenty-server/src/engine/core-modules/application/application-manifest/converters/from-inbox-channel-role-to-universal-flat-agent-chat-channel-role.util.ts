import { getInboxChannelRoleUniversalIdentifier } from 'twenty-shared/application';

import { type UniversalFlatAgentChatChannelRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-agent-chat-channel-role.type';

export const fromInboxChannelRoleToUniversalFlatAgentChatChannelRole = ({
  inboxChannelUniversalIdentifier,
  roleUniversalIdentifier,
  applicationUniversalIdentifier,
  now,
}: {
  inboxChannelUniversalIdentifier: string;
  roleUniversalIdentifier: string;
  applicationUniversalIdentifier: string;
  now: string;
}): UniversalFlatAgentChatChannelRole => ({
  universalIdentifier: getInboxChannelRoleUniversalIdentifier({
    applicationUniversalIdentifier,
    inboxChannelUniversalIdentifier,
    roleUniversalIdentifier,
  }),
  applicationUniversalIdentifier,
  channelUniversalIdentifier: inboxChannelUniversalIdentifier,
  roleUniversalIdentifier,
  createdAt: now,
  updatedAt: now,
});
