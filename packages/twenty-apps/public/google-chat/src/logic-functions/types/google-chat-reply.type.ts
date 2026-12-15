import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';

export type GoogleChatReply = {
  accessToken: string;
  replyTarget: GoogleChatReplyTarget;
  placeholderMessageName: string | undefined;
};
