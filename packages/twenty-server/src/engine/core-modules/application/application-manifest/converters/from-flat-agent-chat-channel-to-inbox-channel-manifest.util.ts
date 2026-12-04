import { type InboxChannelManifest } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type UniversalFlatAgentChatChannel } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-agent-chat-channel.type';

export const fromFlatAgentChatChannelToInboxChannelManifest = ({
  flatAgentChatChannel,
  roleUniversalIdentifiers,
}: {
  flatAgentChatChannel: Pick<
    UniversalFlatAgentChatChannel,
    'universalIdentifier' | 'name' | 'icon' | 'color'
  >;
  roleUniversalIdentifiers: string[];
}): InboxChannelManifest => ({
  universalIdentifier: flatAgentChatChannel.universalIdentifier,
  name: flatAgentChatChannel.name,
  ...(isDefined(flatAgentChatChannel.icon)
    ? { icon: flatAgentChatChannel.icon }
    : {}),
  ...(isDefined(flatAgentChatChannel.color)
    ? { color: flatAgentChatChannel.color }
    : {}),
  ...(isNonEmptyArray(roleUniversalIdentifiers)
    ? { roleUniversalIdentifiers: [...roleUniversalIdentifiers].sort() }
    : {}),
});
