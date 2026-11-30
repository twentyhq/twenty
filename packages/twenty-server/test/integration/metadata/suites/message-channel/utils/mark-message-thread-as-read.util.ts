import { gql } from 'graphql-tag';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';

export const markMessageThreadAsRead = async ({
  messageThreadId,
  token,
}: {
  messageThreadId: string;
  token?: string;
}): Promise<boolean> => {
  const response = await makeGraphqlApiRequest(
    {
      query: gql`
        mutation MarkMessageThreadAsRead($messageThreadId: UUID!) {
          markMessageThreadAsRead(messageThreadId: $messageThreadId)
        }
      `,
      variables: { messageThreadId },
    },
    token,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.markMessageThreadAsRead;
};
