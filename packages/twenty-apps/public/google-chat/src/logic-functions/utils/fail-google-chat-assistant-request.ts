import { type CoreApiClient } from 'twenty-client-sdk/core';

import { GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS } from 'src/logic-functions/constants/google-chat-assistant-request-status';
import { updateGoogleChatAssistantRequest } from 'src/logic-functions/data/update-google-chat-assistant-request';
import { type GoogleChatReply } from 'src/logic-functions/types/google-chat-reply.type';
import { getGoogleChatAssistantFailureText } from 'src/logic-functions/utils/get-google-chat-assistant-failure-text';
import { postGoogleChatReply } from 'src/logic-functions/utils/post-google-chat-reply';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';

export const failGoogleChatAssistantRequest = async ({
  client,
  reply,
  requestId,
  error,
}: {
  client: Pick<CoreApiClient, 'mutation'>;
  reply: GoogleChatReply;
  requestId: string;
  error: unknown;
}): Promise<void> => {
  console.error('[google-chat] could not answer the request', error);

  await updateGoogleChatAssistantRequest({
    client,
    id: requestId,
    status: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.FAILED,
    errorMessage: toErrorMessage(error),
  }).catch((updateError: unknown) => {
    console.error(
      '[google-chat] could not mark the request failed',
      updateError,
    );
  });
  await postGoogleChatReply({
    ...reply,
    text: getGoogleChatAssistantFailureText(error),
  }).catch((sendError: unknown) => {
    console.error('[google-chat] could not send the failure reply', sendError);
  });
};
