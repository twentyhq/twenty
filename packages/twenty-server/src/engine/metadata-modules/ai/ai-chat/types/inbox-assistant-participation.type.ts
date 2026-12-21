import { type InboxAssistantDecision } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-decision.type';

export type InboxAssistantParticipation = InboxAssistantDecision & {
  isInitialMessage: boolean;
};
