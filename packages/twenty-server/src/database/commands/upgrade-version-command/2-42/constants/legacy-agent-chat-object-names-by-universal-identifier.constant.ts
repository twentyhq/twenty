import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

export const LEGACY_AGENT_CHAT_OBJECT_NAMES_BY_UNIVERSAL_IDENTIFIER: Partial<
  Record<string, { nameSingular: string; namePlural: string }>
> = {
  [STANDARD_OBJECTS.inboxThread.universalIdentifier]: {
    nameSingular: 'agentChatThread',
    namePlural: 'agentChatThreads',
  },
  [STANDARD_OBJECTS.inboxThreadParticipant.universalIdentifier]: {
    nameSingular: 'agentChatThreadParticipant',
    namePlural: 'agentChatThreadParticipants',
  },
  [STANDARD_OBJECTS.inboxThreadTarget.universalIdentifier]: {
    nameSingular: 'agentChatThreadTarget',
    namePlural: 'agentChatThreadTargets',
  },
  [STANDARD_OBJECTS.inboxMessage.universalIdentifier]: {
    nameSingular: 'agentMessage',
    namePlural: 'agentMessages',
  },
  [STANDARD_OBJECTS.inboxMessagePart.universalIdentifier]: {
    nameSingular: 'agentMessagePart',
    namePlural: 'agentMessageParts',
  },
  [STANDARD_OBJECTS.inboxMessageReaction.universalIdentifier]: {
    nameSingular: 'agentMessageReaction',
    namePlural: 'agentMessageReactions',
  },
};
