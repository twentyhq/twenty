import { type AgentChatWebPushEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-web-push-event.type';

export type SendAgentChatWebPushNotificationsJobData = {
  workspaceId: string;
  threadId: string;
  event: AgentChatWebPushEvent;
};
