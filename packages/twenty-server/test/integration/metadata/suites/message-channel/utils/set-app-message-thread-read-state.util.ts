import { gql } from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

export const setAppMessageThreadReadState = async ({
  applicationToken,
  messageChannelId,
  threadExternalId,
  isRead,
}: {
  applicationToken: string;
  messageChannelId: string;
  threadExternalId: string;
  isRead: boolean;
}): Promise<number> => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        mutation SetAppMessageThreadReadState(
          $input: SetAppMessageThreadReadStateInput!
        ) {
          setAppMessageThreadReadState(input: $input) {
            updatedMessageCount
          }
        }
      `,
      variables: { input: { messageChannelId, threadExternalId, isRead } },
    },
    applicationToken,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.setAppMessageThreadReadState.updatedMessageCount;
};
