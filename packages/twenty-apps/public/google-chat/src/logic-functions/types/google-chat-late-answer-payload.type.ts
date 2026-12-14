import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';

export type GoogleChatLateAnswerPayload = {
  requestId: string;
  replyTarget: GoogleChatReplyTarget;
  giveUpAtMilliseconds: number;
};
