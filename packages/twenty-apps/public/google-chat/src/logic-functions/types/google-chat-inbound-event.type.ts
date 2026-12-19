import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';
import { type GoogleChatSender } from 'src/logic-functions/types/google-chat-sender.type';

export type GoogleChatInboundEvent =
  | {
      kind: 'MESSAGE';
      sender: GoogleChatSender;
      replyTarget: GoogleChatReplyTarget;
      spaceDisplayName: string | undefined;
      messageName: string;
      text: string;
      isDirectMessage: boolean;
      hasAttachment: boolean;
    }
  | {
      kind: 'ADDED_TO_SPACE';
      sender: GoogleChatSender;
      replyTarget: GoogleChatReplyTarget;
      spaceDisplayName: string | undefined;
      isDirectMessage: boolean;
    }
  | {
      kind: 'REMOVED_FROM_SPACE';
      sender: GoogleChatSender;
      replyTarget: GoogleChatReplyTarget;
      spaceDisplayName: string | undefined;
      isDirectMessage: boolean;
    };
