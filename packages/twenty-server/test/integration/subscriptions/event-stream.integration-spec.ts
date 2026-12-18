import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { v4 } from 'uuid';

import { EventStreamExceptionCode } from 'src/engine/subscriptions/event-stream.exception';
import { type EventStreamService } from 'src/engine/subscriptions/event-stream.service';

describe('Event stream query updates', () => {
  let service: EventStreamService;

  const workspaceId = v4();
  const eventStreamChannelId = v4();
  const stream = { workspaceId, eventStreamChannelId };
  const authContext = { userWorkspaceId: v4(), applicationId: v4() };
  const person = { objectNameSingular: 'person', variables: {} };
  const company = { objectNameSingular: 'company', variables: {} };
  const batch = {
    ...stream,
    authContext,
    queriesToAdd: [
      { queryId: 'people', operationSignature: person },
      { queryId: 'companies', operationSignature: company },
    ],
    queryIdsToRemove: [],
  };

  const readStream = () =>
    service.getStreamData(workspaceId, eventStreamChannelId);

  beforeAll(() => {
    service =
      getAppProviderByClassName<EventStreamService>('EventStreamService');
  });

  afterEach(() => service.destroyEventStream(stream));

  it('updates the stored listeners and preserves unrelated queries', async () => {
    await service.createEventStream({ ...stream, authContext });
    await service.updateQueries(batch);
    await service.updateQueries({
      ...batch,
      queriesToAdd: [{ queryId: 'owner', operationSignature: person }],
      queryIdsToRemove: ['people', 'missing'],
    });

    const stored = await readStream();

    expect(stored?.queries).toEqual({ companies: company, owner: person });
  });

  it('rejects another application of the same user before changing the stream', async () => {
    await service.createEventStream({ ...stream, authContext });
    await expect(
      service.updateQueries({
        ...batch,
        authContext: { ...authContext, applicationId: v4() },
      }),
    ).rejects.toMatchObject({ code: EventStreamExceptionCode.NOT_AUTHORIZED });

    const stored = await readStream();

    expect(stored?.queries).toEqual({});
  });

  it('does not recreate an expired stream', async () => {
    await expect(service.updateQueries(batch)).resolves.toBe(false);
    await expect(readStream()).resolves.toBeUndefined();
  });
});
