import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { runOncePerAppEventOccurrence } from 'src/engine/metadata-modules/event-metadata/utils/run-once-per-app-event-occurrence.util';

const buildCacheStorage = (): Pick<
  CacheStorageService,
  'setIfAbsent' | 'del'
> => {
  const claims = new Set<string>();

  return {
    setIfAbsent: async (key) => {
      if (claims.has(key)) {
        return false;
      }

      claims.add(key);

      return true;
    },
    del: async (key) => claims.delete(key),
  };
};

describe('runOncePerAppEventOccurrence', () => {
  const run = ({
    cacheStorage,
    enqueueRun,
  }: {
    cacheStorage: Pick<CacheStorageService, 'setIfAbsent' | 'del'>;
    enqueueRun: () => Promise<boolean>;
  }) =>
    runOncePerAppEventOccurrence({
      cacheStorage,
      claimKey: 'run-key',
      enqueueRun,
    });

  it('should enqueue a run once for a retried occurrence', async () => {
    const cacheStorage = buildCacheStorage();
    const enqueueRun = jest.fn().mockResolvedValue(true);

    await run({ cacheStorage, enqueueRun });
    await run({ cacheStorage, enqueueRun });

    expect(enqueueRun).toHaveBeenCalledTimes(1);
  });

  it('should let a retry through when the run was not enqueued', async () => {
    const cacheStorage = buildCacheStorage();
    const enqueueRun = jest
      .fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true);

    await run({ cacheStorage, enqueueRun });
    await run({ cacheStorage, enqueueRun });

    expect(enqueueRun).toHaveBeenCalledTimes(2);
  });

  it('should release the claim and rethrow when enqueueing fails', async () => {
    const cacheStorage = buildCacheStorage();
    const enqueueRun = jest
      .fn()
      .mockRejectedValueOnce(new Error('Queue down'))
      .mockResolvedValue(true);

    await expect(run({ cacheStorage, enqueueRun })).rejects.toThrow(
      'Queue down',
    );
    await run({ cacheStorage, enqueueRun });

    expect(enqueueRun).toHaveBeenCalledTimes(2);
  });
});
