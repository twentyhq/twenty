import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';
import { type GoogleChatStreamMessage } from 'src/logic-functions/types/google-chat-stream-message.type';

export type GoogleChatReply = {
  accessToken: string;
  replyTarget: GoogleChatReplyTarget;
  placeholderMessageName: string | undefined;
  // Its token moves on with every status written, so the object is shared and updated in place
  streamMessage: GoogleChatStreamMessage | undefined;
};
