import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { type GoogleChatAssistantRequestStatus } from 'src/logic-functions/types/google-chat-assistant-request-status.type';

export const updateGoogleChatAssistantRequest = async ({
  client,
  id,
  status,
  responseText,
  errorMessage,
}: {
  client: Pick<CoreApiClient, 'mutation'>;
  id: string;
  status: GoogleChatAssistantRequestStatus;
  responseText?: string;
  errorMessage?: string;
}): Promise<void> => {
  await client.mutation({
    updateGoogleChatAssistantRequest: {
      __args: {
        id,
        data: {
          status,
          ...(isDefined(responseText)
            ? { responseText: { blocknote: null, markdown: responseText } }
            : {}),
          ...(isDefined(errorMessage) ? { errorMessage } : {}),
        },
      },
      id: true,
    },
  });
};
