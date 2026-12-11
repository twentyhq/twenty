import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';

export type GoogleChatReply = {
  accessToken: string;
  replyTarget: GoogleChatReplyTarget;
  // The "working on it" message, which the reply replaces when there is one
  placeholderMessageName: string | undefined;
};
