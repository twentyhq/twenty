import { type InboxDeliveryResult } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-delivery-result.type';

export type InboxMemberMessageResult = {
  messageId: string;
  isQueued: boolean;
  streamId?: string;
  turnId?: string;
  delivery: InboxDeliveryResult;
};
