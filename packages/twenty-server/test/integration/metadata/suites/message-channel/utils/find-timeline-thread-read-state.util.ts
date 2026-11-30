import { gql } from 'graphql-tag';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';

export const findTimelineThreadReadState = async ({
  personId,
  messageThreadId,
  token,
}: {
  personId: string;
  messageThreadId: string;
  token?: string;
}): Promise<boolean | undefined> => {
  const response = await makeGraphqlApiRequest(
    {
      query: gql`
        query GetTimelineThreadsFromPersonId(
          $personId: UUID!
          $page: Int!
          $pageSize: Int!
        ) {
          getTimelineThreadsFromPersonId(
            personId: $personId
            page: $page
            pageSize: $pageSize
          ) {
            timelineThreads {
              id
              read
            }
          }
        }
      `,
      variables: { personId, page: 1, pageSize: 10 },
    },
    token,
  );

  expect(response.body.errors).toBeUndefined();

  const timelineThreads: { id: string; read: boolean }[] =
    response.body.data.getTimelineThreadsFromPersonId.timelineThreads;

  return timelineThreads.find(({ id }) => id === messageThreadId)?.read;
};
