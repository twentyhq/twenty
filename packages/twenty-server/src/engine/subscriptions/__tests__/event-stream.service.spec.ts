import { Test } from '@nestjs/testing';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { EVENT_STREAM_TTL_MS } from 'src/engine/subscriptions/constants/event-stream-ttl.constant';
import { EventStreamExceptionCode } from 'src/engine/subscriptions/event-stream.exception';
import { EventStreamService } from 'src/engine/subscriptions/event-stream.service';

jest.mock('src/engine/core-modules/metrics/metrics.service', () => ({
  MetricsService: class {},
}));

const authContext = { userWorkspaceId: 'member', applicationId: 'app' };
const person = { objectNameSingular: 'person', variables: {} };
const company = { objectNameSingular: 'company', variables: {} };
const update = {
  workspaceId: 'workspace',
  eventStreamChannelId: 'channel',
  authContext,
  queriesToAdd: [
    { queryId: 'first', operationSignature: person },
    { queryId: 'second', operationSignature: company },
  ],
  queryIdsToRemove: ['closed'],
};

describe('EventStreamService.updateQueries', () => {
  const cache = { get: jest.fn(), set: jest.fn() };
  const lock = {
    acquireLock: jest.fn().mockResolvedValue('owner'),
    releaseLock: jest.fn(),
  };
  let service: EventStreamService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      providers: [
        EventStreamService,
        CacheLockService,
        { provide: CacheStorageNamespace.EngineSubscriptions, useValue: cache },
        { provide: CacheStorageNamespace.EngineLock, useValue: lock },
        { provide: MetricsService, useValue: {} },
      ],
    }).compile();

    service = module.get(EventStreamService);
  });

  it('applies the whole batch in one locked read and write, preserving other queries', async () => {
    cache.get.mockResolvedValueOnce({
      authContext,
      queries: { closed: person, existing: company },
    });

    await expect(service.updateQueries(update)).resolves.toBe(true);

    expect(lock.acquireLock).toHaveBeenCalledTimes(1);
    expect(cache.get).toHaveBeenCalledTimes(1);
    expect(cache.set).toHaveBeenCalledTimes(1);
    expect(cache.set).toHaveBeenCalledWith(
      'eventStream:workspace:channel',
      {
        authContext,
        queries: { existing: company, first: person, second: company },
      },
      EVENT_STREAM_TTL_MS,
    );
  });

  it('rejects the entire batch for a different application of the same user', async () => {
    cache.get.mockResolvedValueOnce({
      authContext,
      queries: { closed: person },
    });

    await expect(
      service.updateQueries({
        ...update,
        authContext: { ...authContext, applicationId: 'other' },
      }),
    ).rejects.toMatchObject({ code: EventStreamExceptionCode.NOT_AUTHORIZED });

    expect(cache.set).not.toHaveBeenCalled();
  });

  it('does not refresh the stream when a removed query is already gone', async () => {
    cache.get.mockResolvedValueOnce({ authContext, queries: {} });

    await expect(
      service.updateQueries({ ...update, queriesToAdd: [] }),
    ).resolves.toBe(true);

    expect(cache.set).not.toHaveBeenCalled();
  });

  it('reports an expired stream without recreating it', async () => {
    cache.get.mockResolvedValueOnce(undefined);

    await expect(service.updateQueries(update)).resolves.toBe(false);

    expect(cache.set).not.toHaveBeenCalled();
  });
});
