import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { withLegacyAliases } from '@/sdk/define/common/utils/with-legacy-aliases';

const { attachment, company, opportunity, person, workspaceMember } =
  STANDARD_OBJECTS;

const LEGACY_RELATIONS = {
  attachment: {
    fields: { targetAgentChatThread: attachment.fields.targetInboxThread },
    indexes: { agentChatThreadIdIndex: attachment.indexes.inboxThreadIdIndex },
  },
  company: {
    fields: { agentChatThreadTargets: company.fields.inboxThreadTargets },
  },
  opportunity: {
    fields: { agentChatThreadTargets: opportunity.fields.inboxThreadTargets },
  },
  person: {
    fields: { agentChatThreadTargets: person.fields.inboxThreadTargets },
  },
  workspaceMember: {
    fields: {
      agentMessages: workspaceMember.fields.inboxMessages,
      agentChatThreads: workspaceMember.fields.inboxThreads,
      agentChatThreadParticipants:
        workspaceMember.fields.inboxThreadParticipants,
      agentMessageReactions: workspaceMember.fields.inboxMessageReactions,
      assignedAgentChatThreads: workspaceMember.fields.assignedInboxThreads,
    },
  },
} as const;

type SdkStandardObjects = typeof STANDARD_OBJECTS &
  typeof LEGACY_RELATIONS & {
    readonly agentChatThread: typeof STANDARD_OBJECTS.inboxThread;
    readonly agentChatThreadParticipant: typeof STANDARD_OBJECTS.inboxThreadParticipant;
    readonly agentChatThreadTarget: typeof STANDARD_OBJECTS.inboxThreadTarget;
    readonly agentMessage: typeof STANDARD_OBJECTS.inboxMessage;
    readonly agentMessagePart: typeof STANDARD_OBJECTS.inboxMessagePart;
    readonly agentMessageReaction: typeof STANDARD_OBJECTS.inboxMessageReaction;
  };

export const STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS: SdkStandardObjects =
  withLegacyAliases({
    entries: STANDARD_OBJECTS,
    aliases: {
      ...LEGACY_RELATIONS,
      agentChatThread: STANDARD_OBJECTS.inboxThread,
      agentChatThreadParticipant: STANDARD_OBJECTS.inboxThreadParticipant,
      agentChatThreadTarget: STANDARD_OBJECTS.inboxThreadTarget,
      agentMessage: STANDARD_OBJECTS.inboxMessage,
      agentMessagePart: STANDARD_OBJECTS.inboxMessagePart,
      agentMessageReaction: STANDARD_OBJECTS.inboxMessageReaction,
    },
  });
