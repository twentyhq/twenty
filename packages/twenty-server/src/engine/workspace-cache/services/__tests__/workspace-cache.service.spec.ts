import { DiscoveryService, Reflector } from '@nestjs/core';
import { Test, type TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';

import { WorkspaceApiKeyMapCacheService } from 'src/engine/core-modules/api-key/services/workspace-api-key-map-cache.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { WORKSPACE_CACHE_TTL_MS } from 'src/engine/workspace-cache/constants/workspace-cache-ttl-ms.constant';
import { WorkspaceCacheProvider } from 'src/engine/workspace-cache/interfaces/workspace-cache-provider.service';
import { WorkspaceCacheMetricsService } from 'src/engine/workspace-cache/services/workspace-cache-metrics.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ROLES_PERMISSIONS: Record<string, RoleRecordsPermissions> = {};
const REDIS_HASH = 'hash-1';
const APP_VERSION = '1.0.0';

@WorkspaceCache('rolesPermissions', { packingPonderation: 1 })
class RolesPermissionsTestProvider extends WorkspaceCacheProvider<
  Record<string, RoleRecordsPermissions>
> {
  computeForCache() {
    return ROLES_PERMISSIONS;
  }
}

describe('WorkspaceCacheService', () => {
  let module: TestingModule;
  let service: WorkspaceCacheService;
  let redisHashes: Map<string, string>;
  let mget: jest.Mock<Promise<unknown[]>, [string[]]>;
  let expire: jest.Mock;
  let runScript: jest.Mock;
  let missingHashes: Set<string>;
  let evictLocalCacheAfterRedisHashes: (() => void) | null;

  beforeEach(async () => {
    evictLocalCacheAfterRedisHashes = null;

    redisHashes = new Map();
    missingHashes = new Set();
    expire = jest.fn().mockResolvedValue(true);
    runScript = jest.fn();
    mget = jest.fn((keys: string[]) => {
      const values = keys.map((key) => {
        if (missingHashes.has(key)) {
          return undefined;
        }

        const readHash = (hashKey: string) =>
          redisHashes.get(hashKey) ?? REDIS_HASH;

        return key.endsWith(':hash')
          ? readHash(key)
          : {
              hash: readHash(key.replace(`:data:${APP_VERSION}`, ':hash')),
              data: ROLES_PERMISSIONS,
            };
      });
      const result = Promise.resolve(values);
      const evict = evictLocalCacheAfterRedisHashes;

      if (isHashOnlyRequest(keys) && isDefined(evict)) {
        // queueMicrotask is faked by the global fake timers
        void result.then(() => Promise.resolve().then(evict));
      }

      return result;
    });

    module = await Test.createTestingModule({
      providers: [
        WorkspaceCacheService,
        Reflector,
        {
          provide: CacheStorageNamespace.EngineWorkspace,
          useValue: { mget, expire, runScript },
        },
        { provide: getDataSourceToken(), useValue: {} },
        {
          provide: TwentyConfigService,
          useValue: { get: () => APP_VERSION },
        },
        {
          provide: DiscoveryService,
          useValue: {
            getProviders: () => [
              { instance: new RolesPermissionsTestProvider() },
              { instance: new WorkspaceApiKeyMapCacheService() },
            ],
          },
        },
        {
          provide: WorkspaceCacheMetricsService,
          useValue: {
            start: jest.fn(),
            stop: jest.fn(),
            recordUnpacking: jest.fn(),
            recordPackingRun: jest.fn(),
            recordRecompute: jest.fn(),
            recordRedisWrite: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(WorkspaceCacheService);
    await service.onModuleInit();
  });

  afterEach(async () => {
    service.onModuleDestroy();
    await module.close();
  });

  it('should return an entry validated against Redis when the local cache is evicted before the result is assembled', async () => {
    await service.getOrRecompute(WORKSPACE_ID, ['rolesPermissions']);

    // Past the memoizer and the local TTL, so the next read validates the local entry against Redis
    jest.advanceTimersByTime(11_000);

    // Lands where an eviction started elsewhere deletes the entry: after the hash check, before the read
    evictLocalCacheAfterRedisHashes = () => service['localCache'].clear();

    const { rolesPermissions } = await service.getOrRecompute(WORKSPACE_ID, [
      'rolesPermissions',
    ]);

    expect(rolesPermissions).toBe(ROLES_PERMISSIONS);
  });

  it('updates overlapping cached reads only when a checked hash changes', async () => {
    const readBoth = () =>
      service.getOrRecomputeWithHashes(WORKSPACE_ID, [
        'rolesPermissions',
        'apiKeyMap',
      ]);
    const checkPermissions = () =>
      service.getOrRecompute(WORKSPACE_ID, ['rolesPermissions'], {
        checkFreshness: true,
      });

    expect((await readBoth()).hashes.rolesPermissions).toBe(REDIS_HASH);
    await checkPermissions();
    jest.advanceTimersByTime(101);
    mget.mockClear();
    await readBoth();
    expect(mget).not.toHaveBeenCalled();

    redisHashes.set(`rolesPermissions:${WORKSPACE_ID}:hash`, 'hash-2');
    await checkPermissions();
    expect((await readBoth()).hashes.rolesPermissions).toBe('hash-2');
  });

  it('ignores the keys that upgrade commands of past versions still name', async () => {
    await expect(
      service.invalidateAndRecompute(WORKSPACE_ID, [
        'workflowAutomatedTriggerMaps',
      ]),
    ).resolves.toBeUndefined();
    await expect(
      service.flush(WORKSPACE_ID, ['workflowAutomatedTriggerMaps']),
    ).resolves.toBeUndefined();
  });

  it('renews the expiry of entries in use at most once per sweep', async () => {
    const readHashes = () =>
      service.getCacheHashes(WORKSPACE_ID, ['rolesPermissions']);

    await readHashes();
    await readHashes();

    expect(expire.mock.calls).toEqual([
      [`rolesPermissions:${WORKSPACE_ID}:hash`, WORKSPACE_CACHE_TTL_MS],
      [
        `rolesPermissions:${WORKSPACE_ID}:data:${APP_VERSION}`,
        WORKSPACE_CACHE_TTL_MS,
      ],
    ]);

    jest.advanceTimersByTime(60 * 1000);
    await readHashes();

    expect(expire).toHaveBeenCalledTimes(4);
  });

  it('uses the published hash when another server publishes the entry first', async () => {
    const hashKey = `rolesPermissions:${WORKSPACE_ID}:hash`;

    missingHashes.add(hashKey);
    runScript.mockImplementation(async () => {
      missingHashes.delete(hashKey);

      return [0];
    });

    const readCombinedHash = () =>
      service.getOrRecomputeCombinedHash(WORKSPACE_ID, ['rolesPermissions']);

    const hashWhilePublishing = await readCombinedHash();

    expect(runScript).toHaveBeenCalledTimes(1);
    expect(await readCombinedHash()).toBe(hashWhilePublishing);
  });
});

const isHashOnlyRequest = (keys: string[]) =>
  keys.every((key) => key.endsWith(':hash'));
