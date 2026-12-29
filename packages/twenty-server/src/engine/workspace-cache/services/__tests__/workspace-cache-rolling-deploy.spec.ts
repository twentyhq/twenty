import { DiscoveryService, Reflector } from '@nestjs/core';

import { type DataSource } from 'typeorm';

import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { WorkspaceCacheProvider } from 'src/engine/workspace-cache/interfaces/workspace-cache-provider.service';
import { type WorkspaceCacheMetricsService } from 'src/engine/workspace-cache/services/workspace-cache-metrics.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

type StoredRoles = Record<string, RoleRecordsPermissions>;

// One Redis shared by the pods of both releases, with the semantics of the publish script
const createSharedCacheStorage = (redis = new Map<string, string>()) => {
  return {
    mget: async (keys: string[]) =>
      keys.map((key) => {
        const value = redis.get(key);

        return value === undefined ? undefined : JSON.parse(value);
      }),
    expire: async () => true,
    msetAndMdel: async ({
      entries,
      keysToDelete,
    }: {
      entries: { key: string; value: unknown }[];
      keysToDelete: string[];
    }) => {
      entries.forEach(({ key, value }) =>
        redis.set(key, JSON.stringify(value)),
      );
      keysToDelete.forEach((key) => redis.delete(key));
    },
    runScript: async ({ keys, args }: { keys: string[]; args: string[] }) =>
      Array.from({ length: keys.length / 2 }, (_, index) => {
        const [expectedHash, hashToPublish, data] = args.slice(
          1 + index * 3,
          4 + index * 3,
        );

        if ((redis.get(keys[index * 2]) ?? '') !== expectedHash) {
          return 0;
        }

        redis.set(keys[index * 2], hashToPublish);

        if (data !== '') {
          redis.set(keys[index * 2 + 1], data);
        }

        return 1;
      }),
  } as unknown as CacheStorageService;
};

describe('WorkspaceCacheService during a rolling deploy', () => {
  let database: string;
  let computeCountByRelease: Record<string, number>;
  const startedPods: WorkspaceCacheService[] = [];

  const startPod = async (
    cacheStorage: CacheStorageService,
    release: string,
  ) => {
    @WorkspaceCache('rolesPermissions', { packingPonderation: 1 })
    class ReleaseRolesProvider extends WorkspaceCacheProvider<StoredRoles> {
      computeForCache() {
        computeCountByRelease[release] =
          (computeCountByRelease[release] ?? 0) + 1;

        return { shape: release, row: database } as unknown as StoredRoles;
      }
    }

    const pod = new WorkspaceCacheService(
      cacheStorage,
      {} as DataSource,
      {
        getProviders: () => [{ instance: new ReleaseRolesProvider() }],
      } as unknown as DiscoveryService,
      new Reflector(),
      {
        start: jest.fn(),
        stop: jest.fn(),
        recordRecompute: jest.fn(),
        recordRedisWrite: jest.fn(),
      } as unknown as WorkspaceCacheMetricsService,
      { get: () => release } as unknown as TwentyConfigService,
    );

    await pod.onModuleInit();
    startedPods.push(pod);

    return pod;
  };

  const read = async (pod: WorkspaceCacheService) =>
    (
      await pod.getOrRecompute(WORKSPACE_ID, ['rolesPermissions'], {
        checkFreshness: true,
      })
    ).rolesPermissions;

  beforeEach(() => {
    database = 'before';
    computeCountByRelease = {};
  });

  afterEach(() => {
    startedPods.splice(0).forEach((pod) => pod.onModuleDestroy());
  });

  it('never serves a release the data another release cached', async () => {
    const cacheStorage = createSharedCacheStorage();
    const oldPod = await startPod(cacheStorage, '2.75.3');
    const newPod = await startPod(cacheStorage, '2.76.0');

    expect(await read(oldPod)).toEqual({ shape: '2.75.3', row: 'before' });
    expect(await read(newPod)).toEqual({ shape: '2.76.0', row: 'before' });
    expect(await read(oldPod)).toEqual({ shape: '2.75.3', row: 'before' });
  });

  it('rebuilds once per release for an unchanged hash, however many pods read', async () => {
    const cacheStorage = createSharedCacheStorage();
    const hashes = new Set<string | undefined>();

    for (let round = 0; round < 3; round++) {
      for (const release of ['2.75.3', '2.76.0']) {
        const pod = await startPod(cacheStorage, release);

        await read(pod);
        hashes.add(
          (await pod.getCacheHashes(WORKSPACE_ID, ['rolesPermissions']))
            .rolesPermissions,
        );
      }
    }

    expect(computeCountByRelease).toEqual({ '2.75.3': 1, '2.76.0': 1 });
    expect(hashes.size).toBe(1);
  });

  it.each([
    { changedThrough: '2.75.3', readThrough: '2.76.0' },
    { changedThrough: '2.76.0', readThrough: '2.75.3' },
  ])(
    'serves a change made through $changedThrough to pods of $readThrough',
    async ({ changedThrough, readThrough }) => {
      const cacheStorage = createSharedCacheStorage();
      const changingPod = await startPod(cacheStorage, changedThrough);
      const warmPod = await startPod(cacheStorage, readThrough);

      await read(changingPod);
      await read(warmPod);

      database = 'after';
      await changingPod.invalidateAndRecompute(WORKSPACE_ID, [
        'rolesPermissions',
      ]);

      // Holds nothing locally, so only the stored hash can tell it the stored data is stale
      const coldPod = await startPod(cacheStorage, readThrough);

      expect(await read(coldPod)).toEqual({ shape: readThrough, row: 'after' });
      expect(await read(warmPod)).toEqual({ shape: readThrough, row: 'after' });
      expect(computeCountByRelease).toEqual({
        [changedThrough]: 2,
        [readThrough]: 2,
      });
    },
  );

  it('ignores the unversioned data of releases up to 2.76 and drops it on a change', async () => {
    const hashKey = `rolesPermissions:${WORKSPACE_ID}:hash`;
    const unversionedDataKey = `rolesPermissions:${WORKSPACE_ID}:data`;
    const redis = new Map([
      [hashKey, JSON.stringify('hash-1')],
      [unversionedDataKey, JSON.stringify({ shape: '2.76.0', row: 'before' })],
    ]);
    const newPod = await startPod(createSharedCacheStorage(redis), '2.77.0');

    expect(await read(newPod)).toEqual({ shape: '2.77.0', row: 'before' });
    expect(redis.get(hashKey)).toBe(JSON.stringify('hash-1'));
    expect(redis.has(unversionedDataKey)).toBe(true);

    await newPod.invalidateAndRecompute(WORKSPACE_ID, ['rolesPermissions']);

    expect(redis.has(unversionedDataKey)).toBe(false);
  });
});
