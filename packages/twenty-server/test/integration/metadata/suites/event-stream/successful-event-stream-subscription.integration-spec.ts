import { createClient } from 'graphql-sse';
import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { addQueryToEventStream } from 'test/integration/metadata/suites/event-stream/utils/add-query-to-event-stream.util';
import { onEventSubscriptionQueryFactory } from 'test/integration/metadata/suites/event-stream/utils/on-event-subscription-query-factory.util';
import { v4 } from 'uuid';

import {
  type EventSubscriptionDTO,
  type ObjectRecordEventWithQueryIdsDTO,
} from 'src/engine/subscriptions/dtos/event-subscription.dto';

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
    }>(onEventSubscriptionQueryFactory({ eventStreamId }));

    const { value: connectedEvent } = await events.next();

    expect(connectedEvent.errors).toBeUndefined();
    expect(connectedEvent.data.onEventSubscription).toEqual({
      eventStreamId,
      objectRecordEventsWithQueryIds: [],
    });

    const { data, errors } = await addQueryToEventStream({
      input: {
        eventStreamId,
        queryId,
        operationSignature: { objectNameSingular: 'company', variables: {} },
      },
    });

    expect(errors).toBeUndefined();
    expect(data).toEqual({ addQueryToEventStream: true });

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
