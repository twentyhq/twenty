import { type CoreApiClient } from 'twenty-client-sdk/core';

import { GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS } from 'src/logic-functions/constants/google-chat-assistant-request-status';
import { GOOGLE_CHAT_ASSISTANT_STILL_RUNNING_TEXT } from 'src/logic-functions/constants/google-chat-assistant-still-running-text';
import { GOOGLE_CHAT_LATE_ANSWER_GIVE_UP_AFTER_MS } from 'src/logic-functions/constants/google-chat-late-answer-give-up-after-ms';
import { updateGoogleChatAssistantRequest } from 'src/logic-functions/data/update-google-chat-assistant-request';
import { type GoogleChatReply } from 'src/logic-functions/types/google-chat-reply.type';
import { enqueueGoogleChatLateAnswer } from 'src/logic-functions/utils/enqueue-google-chat-late-answer';
import { postGoogleChatReply } from 'src/logic-functions/utils/post-google-chat-reply';

export const keepWaitingForGoogleChatAssistantAnswer = async ({
  client,
  reply,
  requestId,
}: {
  client: Pick<CoreApiClient, 'mutation'>;
  reply: GoogleChatReply;
  requestId: string;
}): Promise<boolean> => {
  try {
    await updateGoogleChatAssistantRequest({
      client,
      id: requestId,
      status: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.STILL_RUNNING,
    });
    await enqueueGoogleChatLateAnswer({
      requestId,
      replyTarget: reply.replyTarget,
      giveUpAtMilliseconds:
        Date.now() + GOOGLE_CHAT_LATE_ANSWER_GIVE_UP_AFTER_MS,
    });
  } catch (error) {
    console.error('[google-chat] could not keep waiting for the answer', error);

    return false;
  }

  await postGoogleChatReply({
    ...reply,
    text: GOOGLE_CHAT_ASSISTANT_STILL_RUNNING_TEXT,
  }).catch((sendError: unknown) => {
    console.warn(
      '[google-chat] could not send the still running note',
      sendError,
    );
  });

  return true;
};
