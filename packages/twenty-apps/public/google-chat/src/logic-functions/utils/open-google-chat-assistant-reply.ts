import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_ASSISTANT_STATUS_WRITE_TIMEOUT_MS } from 'src/logic-functions/constants/google-chat-assistant-status-write-timeout-ms';
import {
  GOOGLE_CHAT_ASSISTANT_PROGRESS_TEXT,
  GOOGLE_CHAT_ASSISTANT_THINKING_TEXT,
} from 'src/logic-functions/constants/google-chat-assistant-thinking-text';
import { type GoogleChatReply } from 'src/logic-functions/types/google-chat-reply.type';
import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';
import { sendGoogleChatMessage } from 'src/logic-functions/utils/send-google-chat-message';
import { startGoogleChatStreamMessage } from 'src/logic-functions/utils/start-google-chat-stream-message';

export const openGoogleChatAssistantReply = async ({
  accessToken,
  replyTarget,
  messageName,
  isDirectMessage,
}: {
  accessToken: string;
  replyTarget: GoogleChatReplyTarget;
  messageName: string;
  isDirectMessage: boolean;
}): Promise<GoogleChatReply> => {
  // A stream is a reply to a message, which a direct message folds into a thread that hides the answer.
  // Google Chat does not stream everywhere either, so a placeholder message stands in for both.
  const streamMessage = isDirectMessage
    ? undefined
    : await startGoogleChatStreamMessage({
        accessToken,
        spaceName: replyTarget.spaceName,
        referencedMessageName: messageName,
        progressText: GOOGLE_CHAT_ASSISTANT_PROGRESS_TEXT,
        deadlineAtMs:
          Date.now() + GOOGLE_CHAT_ASSISTANT_STATUS_WRITE_TIMEOUT_MS,
      }).catch((error: unknown) => {
        console.warn('[google-chat] could not start a stream', error);

        return undefined;
      });

  if (isDefined(streamMessage)) {
    return {
      accessToken,
      replyTarget,
      placeholderMessageName: undefined,
      streamMessage,
    };
  }

  const placeholderMessageName = await sendGoogleChatMessage({
    accessToken,
    replyTarget,
    text: GOOGLE_CHAT_ASSISTANT_THINKING_TEXT,
  }).catch((error: unknown) => {
    console.warn('[google-chat] could not send the placeholder', error);

    return undefined;
  });

  return {
    accessToken,
    replyTarget,
    placeholderMessageName,
    streamMessage: undefined,
  };
};
