import { isNonEmptyArray } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS } from 'src/logic-functions/constants/google-chat-assistant-request-status';

export const claimLateGoogleChatAssistantRequest = async ({
  client,
  id,
}: {
  client: Pick<CoreApiClient, 'mutation'>;
  id: string;
}): Promise<boolean> => {
  const mutationResult = await client.mutation({
    updateGoogleChatAssistantRequests: {
      __args: {
        data: { status: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.PROCESSING },
        filter: {
          id: { eq: id },
          status: { eq: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.STILL_RUNNING },
        },
      },
      id: true,
    },
  });

  return isNonEmptyArray(mutationResult.updateGoogleChatAssistantRequests);
};
