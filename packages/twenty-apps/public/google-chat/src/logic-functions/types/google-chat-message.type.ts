import { type GoogleChatAttachment } from 'src/logic-functions/types/google-chat-attachment.type';
import { type GoogleChatSpace } from 'src/logic-functions/types/google-chat-space.type';

export type GoogleChatMessage = {
  name?: string;
  text?: string;
  // The text without the mention of the app
  argumentText?: string;
  thread?: { name?: string };
  space?: GoogleChatSpace;
  attachment?: GoogleChatAttachment[];
  // Set when the message holds a link matching a link preview URL pattern of the Chat app
  matchedUrl?: { url?: string };
  annotations?: {
    type?: string;
    userMention?: { user?: { type?: string } };
  }[];
};
