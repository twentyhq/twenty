import { type AiChatFileAttachment } from 'src/engine/metadata-modules/ai/ai-chat/types/ai-chat-file-attachment.type';

export type InboxMemberMessage = {
  id?: string;
  text: string;
  attachments?: AiChatFileAttachment[];
  quotedMessageId?: string;
};
