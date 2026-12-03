import { computeDeterministicUuid } from '@/application/deterministic-identifier/compute-deterministic-uuid.util';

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
