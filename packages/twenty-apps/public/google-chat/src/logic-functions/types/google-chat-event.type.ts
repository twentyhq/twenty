import { type GoogleChatMessage } from 'src/logic-functions/types/google-chat-message.type';
import { type GoogleChatSpace } from 'src/logic-functions/types/google-chat-space.type';
import { type GoogleChatUser } from 'src/logic-functions/types/google-chat-user.type';

// Event of a Chat app built as a Google Workspace add-on, the only kind Google creates since July 2025
export type GoogleChatEvent = {
  chat?: {
    user?: GoogleChatUser;
    messagePayload?: { space?: GoogleChatSpace; message?: GoogleChatMessage };
    addedToSpacePayload?: { space?: GoogleChatSpace };
    removedFromSpacePayload?: { space?: GoogleChatSpace };
    systemCommandPayload?: {
      systemCommandMetadata?: { cancelStream?: { streamMessage?: string } };
    };
  };
};
