import { type InboxChannelManifest } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type UniversalFlatInboxChannel } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-inbox-channel.type';

export const fromFlatInboxChannelToInboxChannelManifest = ({
  flatInboxChannel,
  roleUniversalIdentifiers,
}: {
  flatInboxChannel: Pick<
    UniversalFlatInboxChannel,
    'universalIdentifier' | 'name' | 'icon' | 'color'
  >;
  roleUniversalIdentifiers: string[];
}): InboxChannelManifest => ({
  universalIdentifier: flatInboxChannel.universalIdentifier,
  name: flatInboxChannel.name,
  ...(isDefined(flatInboxChannel.icon) ? { icon: flatInboxChannel.icon } : {}),
  ...(isDefined(flatInboxChannel.color)
    ? { color: flatInboxChannel.color }
    : {}),
  ...(isNonEmptyArray(roleUniversalIdentifiers)
    ? { roleUniversalIdentifiers: [...roleUniversalIdentifiers].sort() }
    : {}),
});
