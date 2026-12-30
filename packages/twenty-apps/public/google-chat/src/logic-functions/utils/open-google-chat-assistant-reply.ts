import { isNonEmptyString } from '@sniptt/guards';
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
}: {
  accessToken: string;
  replyTarget: GoogleChatReplyTarget;
  messageName: string;
}): Promise<GoogleChatReply> => {
  // A stream lands in the thread of its message and is not available everywhere, so a placeholder message stands in
  const streamMessage = isNonEmptyString(replyTarget.threadName)
    ? await startGoogleChatStreamMessage({
        accessToken,
        spaceName: replyTarget.spaceName,
        referencedMessageName: messageName,
        progressText: GOOGLE_CHAT_ASSISTANT_PROGRESS_TEXT,
        deadlineAtMs:
          Date.now() + GOOGLE_CHAT_ASSISTANT_STATUS_WRITE_TIMEOUT_MS,
      }).catch((error: unknown) => {
        console.warn('[google-chat] could not start a stream', error);

        return undefined;
      })
    : undefined;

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
