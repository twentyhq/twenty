import { type InboxReplyDecision } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-reply-decision.enum';

export type InboxAssistantDecision = {
  isAssistantParticipant: boolean;
  replyDecision: InboxReplyDecision;
};
