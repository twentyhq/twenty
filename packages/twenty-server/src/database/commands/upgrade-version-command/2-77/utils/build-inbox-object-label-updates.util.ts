import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type FlatObjectMetadataMaps } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const INBOX_OBJECT_LABEL_UPDATES = {
  [STANDARD_OBJECTS.inboxThread.universalIdentifier]: {
    previousLabel: 'Chat',
    label: 'Inbox thread',
    previousDescription: 'Agent chat thread',
    description: 'A conversation in the inbox',
  },
  [STANDARD_OBJECTS.inboxThreadTarget.universalIdentifier]: {
    previousLabel: 'Agent chat thread target',
    label: 'Inbox thread target',
    previousDescription: 'Record an agent chat thread is attached to',
    description: 'A record linked to an inbox thread',
  },
  [STANDARD_OBJECTS.inboxThreadParticipant.universalIdentifier]: {
    previousLabel: 'Chat thread participant',
    label: 'Inbox thread participant',
    previousDescription: 'Read and inbox state of a member in a chat thread',
    description: 'Read status and inbox state for a member of a thread',
  },
  [STANDARD_OBJECTS.inboxMessage.universalIdentifier]: {
    previousLabel: 'Agent message',
    label: 'Inbox message',
    previousDescription: 'Agent message',
    description: 'A message in an inbox thread',
  },
  [STANDARD_OBJECTS.inboxMessagePart.universalIdentifier]: {
    previousLabel: 'Agent message part',
    label: 'Inbox message part',
    previousDescription: 'Agent message part',
    description: 'Part of an inbox message',
  },
  [STANDARD_OBJECTS.inboxMessageReaction.universalIdentifier]: {
    previousLabel: 'Chat message reaction',
    label: 'Inbox message reaction',
    previousDescription:
      'Emoji reaction of a workspace member to a chat message',
    description: 'An emoji reaction to an inbox message',
  },
};

export const buildInboxObjectLabelUpdates = ({
  flatObjectMetadataMaps,
  now,
}: {
  flatObjectMetadataMaps: Pick<FlatObjectMetadataMaps, 'byUniversalIdentifier'>;
  now: string;
}): FlatObjectMetadata[] => {
  const updates: FlatObjectMetadata[] = [];

  for (const [universalIdentifier, defaults] of Object.entries(
    INBOX_OBJECT_LABEL_UPDATES,
  )) {
    const objectMetadata =
      flatObjectMetadataMaps.byUniversalIdentifier[universalIdentifier];

    if (
      !isDefined(objectMetadata) ||
      objectMetadata.applicationUniversalIdentifier !==
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
    ) {
      continue;
    }

    const hasDefaultSingular =
      objectMetadata.labelSingular === defaults.previousLabel;
    const hasDefaultPlural =
      objectMetadata.labelPlural === `${defaults.previousLabel}s`;
    const hasDefaultDescription =
      objectMetadata.description === defaults.previousDescription;

    if (!hasDefaultSingular && !hasDefaultPlural && !hasDefaultDescription) {
      continue;
    }

    updates.push({
      ...objectMetadata,
      ...(hasDefaultSingular && { labelSingular: defaults.label }),
      ...(hasDefaultPlural && { labelPlural: `${defaults.label}s` }),
      ...(hasDefaultDescription && { description: defaults.description }),
      updatedAt: now,
    });
  }

  return updates;
};
