import { isNonEmptyArray } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS } from 'src/logic-functions/constants/google-chat-assistant-request-status';
import { GOOGLE_CHAT_ASSISTANT_REQUEST_TIMEOUT_SECONDS } from 'src/logic-functions/constants/google-chat-assistant-request-timeout-seconds';

export const claimGoogleChatAssistantRequest = async ({
  client,
  id,
}: {
  client: Pick<CoreApiClient, 'mutation'>;
  id: string;
}): Promise<boolean> => {
  const leaseCutoff = new Date(
    Date.now() - GOOGLE_CHAT_ASSISTANT_REQUEST_TIMEOUT_SECONDS * 1000,
  ).toISOString();

  const mutationResult = await client.mutation({
    updateGoogleChatAssistantRequests: {
      __args: {
        data: { status: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.PROCESSING },
        filter: {
          and: [
            { id: { eq: id } },
            {
              or: [
                {
                  status: { eq: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.PENDING },
                },
                {
                  status: {
                    eq: GOOGLE_CHAT_ASSISTANT_REQUEST_STATUS.PROCESSING,
                  },
                  updatedAt: { lt: leaseCutoff },
                },
              ],
            },
          ],
        },
      },
      id: true,
    },
  });

  return isNonEmptyArray(mutationResult.updateGoogleChatAssistantRequests);
};
