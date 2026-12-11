import { type CoreApiClient } from 'twenty-client-sdk/core';

import { GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS } from 'src/logic-functions/constants/google-chat-assistant-request-status';
import { updateGoogleChatAssistantRequest } from 'src/logic-functions/data/update-google-chat-assistant-request';
import { type GoogleChatReply } from 'src/logic-functions/types/google-chat-reply.type';
import { buildGoogleChatAssistantAnswerText } from 'src/logic-functions/utils/build-google-chat-assistant-answer-text';
import { postGoogleChatReply } from 'src/logic-functions/utils/post-google-chat-reply';

export const deliverGoogleChatAssistantAnswer = async ({
  client,
  reply,
  requestId,
  responseText,
  workspaceBaseUrl,
  deadlineAtMs,
}: {
  client: Pick<CoreApiClient, 'mutation'>;
  reply: GoogleChatReply;
  requestId: string;
  responseText: string;
  workspaceBaseUrl: string | undefined;
  deadlineAtMs: number;
}): Promise<void> => {
  await postGoogleChatReply({
    ...reply,
    text: buildGoogleChatAssistantAnswerText({
      responseText,
      requestId,
      workspaceBaseUrl,
    }),
    deadlineAtMs,
  });
  await updateGoogleChatAssistantRequest({
    client,
    id: requestId,
    status: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.DONE,
    responseText,
  }).catch((updateError: unknown) => {
    console.error('[google-chat] could not mark the request done', updateError);
  });
};
