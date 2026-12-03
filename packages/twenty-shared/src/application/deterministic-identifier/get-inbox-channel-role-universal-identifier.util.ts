import { computeDeterministicUuid } from '@/application/deterministic-identifier/compute-deterministic-uuid.util';

// A channel's access for a role is identified by the role, within its channel.
export const getInboxChannelRoleUniversalIdentifier = ({
  applicationUniversalIdentifier,
  inboxChannelUniversalIdentifier,
  roleUniversalIdentifier,
}: {
  applicationUniversalIdentifier: string;
  inboxChannelUniversalIdentifier: string;
  roleUniversalIdentifier: string;
}): string =>
  computeDeterministicUuid({
    entityNamespace: 'agentChatChannelRole',
    value: `${inboxChannelUniversalIdentifier}:${roleUniversalIdentifier}`,
    applicationUniversalIdentifier,
  });
