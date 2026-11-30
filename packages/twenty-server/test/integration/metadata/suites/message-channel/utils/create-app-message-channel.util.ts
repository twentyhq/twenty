import { gql } from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type MessageChannelVisibility } from 'twenty-shared/types';

export const createAppMessageChannel = async ({
  applicationToken,
  connectedAccountId,
  handle,
  visibility,
}: {
  applicationToken: string;
  connectedAccountId: string;
  handle: string;
  visibility: MessageChannelVisibility;
}): Promise<string> => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        mutation CreateAppMessageChannel(
          $input: CreateAppMessageChannelInput!
        ) {
          createAppMessageChannel(input: $input) {
            id
          }
        }
      `,
      variables: { input: { connectedAccountId, handle, visibility } },
    },
    applicationToken,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.createAppMessageChannel.id;
};
