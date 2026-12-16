import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

export const LEGACY_AGENT_CHAT_RELATION_FIELD_NAMES_BY_UNIVERSAL_IDENTIFIER: Partial<
  Record<string, { name: string; joinColumnName?: string }>
> = {
  [STANDARD_OBJECTS.attachment.fields.targetInboxThread
    .universalIdentifier]: {
    name: 'targetAgentChatThread',
    joinColumnName: 'targetAgentChatThreadId',
  },
  [STANDARD_OBJECTS.person.fields.inboxThreadTargets.universalIdentifier]: {
    name: 'agentChatThreadTargets',
  },
  [STANDARD_OBJECTS.company.fields.inboxThreadTargets.universalIdentifier]:
    { name: 'agentChatThreadTargets' },
  [STANDARD_OBJECTS.opportunity.fields.inboxThreadTargets
    .universalIdentifier]: { name: 'agentChatThreadTargets' },
  [STANDARD_OBJECTS.workspaceMember.fields.inboxThreads
    .universalIdentifier]: { name: 'agentChatThreads' },
  [STANDARD_OBJECTS.workspaceMember.fields.inboxThreadParticipants
    .universalIdentifier]: { name: 'agentChatThreadParticipants' },
  [STANDARD_OBJECTS.workspaceMember.fields.assignedInboxThreads
    .universalIdentifier]: { name: 'assignedAgentChatThreads' },
  [STANDARD_OBJECTS.workspaceMember.fields.inboxMessages.universalIdentifier]: {
    name: 'agentMessages',
  },
  [STANDARD_OBJECTS.workspaceMember.fields.inboxMessageReactions
    .universalIdentifier]: { name: 'agentMessageReactions' },
};
