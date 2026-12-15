import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

export const findGoogleChatAssistantRequestId = async ({
  client,
  googleChatSpaceName,
  googleChatMessageName,
}: {
  client: Pick<CoreApiClient, 'query'>;
  googleChatSpaceName: string;
  googleChatMessageName: string;
}): Promise<string | undefined> => {
  const queryResult = await client.query({
    googleChatAssistantRequests: {
      __args: {
        filter: {
          googleChatSpaceName: { eq: googleChatSpaceName },
          googleChatMessageName: { eq: googleChatMessageName },
        },
        first: 1,
      },
      edges: { node: { id: true } },
    },
  });

  const requestId =
    queryResult.googleChatAssistantRequests?.edges?.[0]?.node?.id;

  return isNonEmptyString(requestId) ? requestId : undefined;
};
