import { getInboxChannelRoleUniversalIdentifier } from 'twenty-shared/application';

import { type UniversalFlatInboxChannelRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-inbox-channel-role.type';

export const fromInboxChannelRoleToUniversalFlatInboxChannelRole = ({
  inboxChannelUniversalIdentifier,
  roleUniversalIdentifier,
  applicationUniversalIdentifier,
  now,
}: {
  inboxChannelUniversalIdentifier: string;
  roleUniversalIdentifier: string;
  applicationUniversalIdentifier: string;
  now: string;
}): UniversalFlatInboxChannelRole => ({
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
