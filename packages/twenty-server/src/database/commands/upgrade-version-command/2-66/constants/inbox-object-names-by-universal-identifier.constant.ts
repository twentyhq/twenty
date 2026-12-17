import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

export const INBOX_OBJECT_NAMES_BY_UNIVERSAL_IDENTIFIER: Partial<
  Record<string, { nameSingular: string; namePlural: string }>
> = {
  [STANDARD_OBJECTS.inboxThread.universalIdentifier]: {
    nameSingular: 'inboxThread',
    namePlural: 'inboxThreads',
  },
  [STANDARD_OBJECTS.inboxThreadParticipant.universalIdentifier]: {
    nameSingular: 'inboxThreadParticipant',
    namePlural: 'inboxThreadParticipants',
  },
  [STANDARD_OBJECTS.inboxThreadTarget.universalIdentifier]: {
    nameSingular: 'inboxThreadTarget',
    namePlural: 'inboxThreadTargets',
  },
  [STANDARD_OBJECTS.inboxMessage.universalIdentifier]: {
    nameSingular: 'inboxMessage',
    namePlural: 'inboxMessages',
  },
  [STANDARD_OBJECTS.inboxMessagePart.universalIdentifier]: {
    nameSingular: 'inboxMessagePart',
    namePlural: 'inboxMessageParts',
  },
  [STANDARD_OBJECTS.inboxMessageReaction.universalIdentifier]: {
    nameSingular: 'inboxMessageReaction',
    namePlural: 'inboxMessageReactions',
  },
};
