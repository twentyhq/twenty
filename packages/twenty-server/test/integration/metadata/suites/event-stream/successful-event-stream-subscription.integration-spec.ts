import { createClient } from 'graphql-sse';
import gql from 'graphql-tag';
import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { v4 } from 'uuid';

import {
  type EventSubscriptionDTO,
  type ObjectRecordEventWithQueryIdsDTO,
} from 'src/engine/subscriptions/dtos/event-subscription.dto';

const ON_EVENT_SUBSCRIPTION = `
  subscription OnEventSubscription($eventStreamId: String!) {
    onEventSubscription(eventStreamId: $eventStreamId) {
      eventStreamId
      objectRecordEventsWithQueryIds {
        queryIds
        objectRecordEvent {
          action
          objectNameSingular
          recordId
        }
      }
    }
  }
`;

describe('event stream subscription should succeed', () => {
  const companyId = v4();
  const eventStreamId = v4();
  const queryId = 'all-companies';

  const client = createClient({
    url: `http://localhost:${APP_PORT}/metadata`,
    headers: { Authorization: `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}` },
    retryAttempts: 0,
  });

  afterAll(async () => {
    client.dispose();
    await destroyOneOperation({
      objectMetadataSingularName: 'company',
      recordId: companyId,
    });
  });

  it('should deliver a created record to the query registered on the stream', async () => {
    const events = client.iterate<{
      onEventSubscription: EventSubscriptionDTO;
    }>({ query: ON_EVENT_SUBSCRIPTION, variables: { eventStreamId } });

    const { value: connectedEvent } = await events.next();

    expect(connectedEvent.errors).toBeUndefined();
    expect(connectedEvent.data.onEventSubscription).toEqual({
      eventStreamId,
      objectRecordEventsWithQueryIds: [],
    });

    const addQueryResponse = await makeMetadataApiRequest({
      query: gql`
        mutation AddQueryToEventStream($input: AddQuerySubscriptionInput!) {
          addQueryToEventStream(input: $input)
        }
      `,
      variables: {
        input: {
          eventStreamId,
          queryId,
          operationSignature: { objectNameSingular: 'company', variables: {} },
        },
      },
    });

    expect(addQueryResponse.body).toEqual({
      data: { addQueryToEventStream: true },
    });

    await createOneOperation({
      objectMetadataSingularName: 'company',
      input: { id: companyId, name: 'Event stream company' },
    });

    let deliveredEvents: ObjectRecordEventWithQueryIdsDTO[] = [];

    for await (const event of events) {
      expect(event.errors).toBeUndefined();

      deliveredEvents =
        event.data?.onEventSubscription.objectRecordEventsWithQueryIds ?? [];

      if (deliveredEvents.length > 0) {
        break;
      }
    }

    expect(deliveredEvents).toEqual([
      {
        queryIds: [queryId],
        objectRecordEvent: {
          action: 'CREATED',
          objectNameSingular: 'company',
          recordId: companyId,
        },
      },
    ]);
  });
});
