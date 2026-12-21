import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

export const createGoogleChatAssistantRequestOrThrow = async ({
  client,
  name,
  googleChatSpaceName,
  googleChatMessageName,
  googleChatUserId,
  workspaceMemberId,
  requestText,
}: {
  client: Pick<CoreApiClient, 'mutation'>;
  name: string;
  googleChatSpaceName: string;
  googleChatMessageName: string;
  googleChatUserId: string;
  workspaceMemberId: string;
  requestText: string;
}): Promise<string> => {
  const mutationResult = await client.mutation({
    createGoogleChatAssistantRequest: {
      __args: {
        data: {
          name,
          googleChatSpaceName,
          googleChatMessageName,
          googleChatUserId,
          workspaceMemberId,
          requestText: { blocknote: null, markdown: requestText },
        },
      },
      id: true,
    },
  });

  const requestId = mutationResult.createGoogleChatAssistantRequest?.id;

  if (!isNonEmptyString(requestId)) {
    throw new Error('createGoogleChatAssistantRequest did not return an id');
  }

  return requestId;
};
