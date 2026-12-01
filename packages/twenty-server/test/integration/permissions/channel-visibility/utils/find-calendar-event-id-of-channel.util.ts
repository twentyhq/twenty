import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';

export const findCalendarEventIdOfChannel = async (
  calendarChannelId: string,
): Promise<string> => {
  const response = await makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'calendarEvent',
      objectMetadataPluralName: 'calendarEvents',
      gqlFields: 'id',
      filter: {
        calendarChannelEventAssociations: {
          calendarChannelId: { eq: calendarChannelId },
        },
      },
    }),
    APPLE_JANE_ADMIN_ACCESS_TOKEN,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.calendarEvents.edges[0].node.id;
};
