import { type InboxChannelManifest } from 'twenty-shared/application';

import { type UniversalFlatInboxChannel } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-inbox-channel.type';

export const fromInboxChannelManifestToUniversalFlatInboxChannel = ({
  inboxChannelManifest,
  position,
  applicationUniversalIdentifier,
  now,
}: {
  inboxChannelManifest: Pick<
    InboxChannelManifest,
    'universalIdentifier' | 'name' | 'icon' | 'color'
  >;
  position: number;
  applicationUniversalIdentifier: string;
  now: string;
}): UniversalFlatInboxChannel => ({
  universalIdentifier: inboxChannelManifest.universalIdentifier,
  applicationUniversalIdentifier,
  name: inboxChannelManifest.name.trim(),
  icon: inboxChannelManifest.icon ?? null,
  color: inboxChannelManifest.color ?? null,
  position,
  channelRoleUniversalIdentifiers: [],
  navigationMenuItemUniversalIdentifiers: [],
  createdAt: now,
  updatedAt: now,
});
