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
      // Set when Google sent the message only for its link: the app was not addressed
      linkPreviewUrl: string | undefined;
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
      spaceName: string;
    };
