import { type InboxWebPushEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-web-push-event.type';

export type SendInboxWebPushNotificationsJobData = {
  workspaceId: string;
  threadId: string;
  event: InboxWebPushEvent;
};
