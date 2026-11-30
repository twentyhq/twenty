import { gql } from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

type IngestedAppMessage = { externalId: string; messageThreadId: string };

export const ingestAppMessages = async ({
  applicationToken,
  messageChannelId,
  messages,
}: {
  applicationToken: string;
  messageChannelId: string;
  messages: Record<string, unknown>[];
}): Promise<IngestedAppMessage[]> => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        mutation IngestAppMessages($input: IngestAppMessagesInput!) {
          ingestAppMessages(input: $input) {
            messages {
              externalId
              messageThreadId
            }
          }
        }
      `,
      variables: { input: { messageChannelId, messages } },
    },
    applicationToken,
  );

  await waitForAllJobsToFinish();

  expect(response.body.errors).toBeUndefined();

  return response.body.data.ingestAppMessages.messages;
};
