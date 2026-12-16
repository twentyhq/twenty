import { type InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';

export type AgentConversationMessageText = {
  role: InboxMessageRole.USER | InboxMessageRole.ASSISTANT;
  text: string;
};
