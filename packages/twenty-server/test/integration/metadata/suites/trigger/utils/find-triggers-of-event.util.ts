import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

export const findTriggersOfEvent = async ({
  eventUniversalIdentifier,
  token,
}: {
  eventUniversalIdentifier: string;
  token?: string;
}) => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        query TriggersOfEvent($eventUniversalIdentifier: UUID!) {
          triggersOfEvent(eventUniversalIdentifier: $eventUniversalIdentifier) {
            targetName
            isActive
            agentId
            workflowId
          }
        }
      `,
      variables: { eventUniversalIdentifier },
    },
    token,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.triggersOfEvent;
};
