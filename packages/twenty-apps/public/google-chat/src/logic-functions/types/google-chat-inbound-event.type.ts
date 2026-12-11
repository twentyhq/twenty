import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';
import { type GoogleChatSender } from 'src/logic-functions/types/google-chat-sender.type';

export type GoogleChatInboundEvent =
  | {
      kind: 'MESSAGE';
      sender: GoogleChatSender;
      replyTarget: GoogleChatReplyTarget;
      messageName: string;
      text: string;
      isDirectMessage: boolean;
      hasAttachment: boolean;
    }
  | {
      kind: 'ADDED_TO_SPACE';
      sender: GoogleChatSender;
      replyTarget: GoogleChatReplyTarget;
      isDirectMessage: boolean;
    };
