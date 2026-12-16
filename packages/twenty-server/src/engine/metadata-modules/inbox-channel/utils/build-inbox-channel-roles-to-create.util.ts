import { v4, v7 } from 'uuid';

export const buildInboxChannelRolesToCreate = ({
  channelUniversalIdentifier,
  roleUniversalIdentifiers,
  applicationUniversalIdentifier,
  now,
}: {
  channelUniversalIdentifier: string;
  roleUniversalIdentifiers: string[];
  applicationUniversalIdentifier: string;
  now: string;
}) =>
  roleUniversalIdentifiers.map((roleUniversalIdentifier) => ({
    id: v7(),
    universalIdentifier: v4(),
    channelUniversalIdentifier,
    roleUniversalIdentifier,
    applicationUniversalIdentifier,
    createdAt: now,
    updatedAt: now,
  }));
