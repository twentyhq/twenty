import { DiscoveryService, Reflector } from '@nestjs/core';
import { Test, type TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';

import { WorkspaceMemberRecordCache } from 'src/engine/core-modules/user/services/workspace-member-record-cache';
import { type WorkspaceCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';
import { WorkspaceApiKeyMapCacheService } from 'src/engine/core-modules/api-key/services/workspace-api-key-map-cache.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { WorkspaceCacheProvider } from 'src/engine/workspace-cache/interfaces/workspace-cache-provider.service';
import { WorkspaceCacheMetricsService } from 'src/engine/workspace-cache/services/workspace-cache-metrics.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ROLES_PERMISSIONS: Record<string, RoleRecordsPermissions> = {};
const REDIS_HASH = 'hash-1';

@WorkspaceCache('rolesPermissions', { packingPonderation: 1 })
class RolesPermissionsTestProvider extends WorkspaceCacheProvider<
  Record<string, RoleRecordsPermissions>
> {
  computeForCache() {
    return ROLES_PERMISSIONS;
  }
}

@WorkspaceCache('flatWorkspaceMemberMaps', {
  localDataOnly: true,
  packingPonderation: 1,
})
class MemberMapsTestProvider extends WorkspaceCacheProvider<
  WorkspaceCacheDataMap['flatWorkspaceMemberMaps']
> {
  computeForCache() {
    return {
      byId: {},
      idByUserId: {},
      idByUserWorkspaceId: {},
      userWorkspaceIdByUserId: {},
      records: new WorkspaceMemberRecordCache(
        WORKSPACE_ID,
        { mget: jest.fn(), msetAndMdel: jest.fn() },
        jest.fn(),
        {},
      ),
    };
  }
}

describe('WorkspaceCacheService', () => {
  let module: TestingModule;
  let service: WorkspaceCacheService;
  let redisHashes: Map<string, string>;
  let mget: jest.Mock<Promise<unknown[]>, [string[]]>;
  let evictLocalCacheAfterRedisHashes: (() => void) | null;

  beforeEach(async () => {
    evictLocalCacheAfterRedisHashes = null;

    redisHashes = new Map();
    mget = jest.fn((keys: string[]) => {
      const values = keys.map((key) =>
        key.endsWith(':hash')
          ? (redisHashes.get(key) ?? REDIS_HASH)
          : ROLES_PERMISSIONS,
      );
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
          useValue: { mget, runScript: jest.fn().mockResolvedValue([1]) },
        },
        { provide: getDataSourceToken(), useValue: {} },
        {
          provide: DiscoveryService,
          useValue: {
            getProviders: () => [
              { instance: new RolesPermissionsTestProvider() },
              { instance: new MemberMapsTestProvider() },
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
            recordRecompute: jest.fn(),
            recordRedisWrite: jest.fn(),
            recordPackingRun: jest.fn(),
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

  it('reuses member identities across record versions but never after a membership change', async () => {
    const key = 'flatWorkspaceMemberMaps';
    const redisKey = `${key}:${WORKSPACE_ID}:hash`;
    const read = () =>
      service.getOrRecomputeWithHashes(WORKSPACE_ID, [key], {
        checkFreshness: true,
      });
    redisHashes.set(redisKey, 'members');
    const identities = (await read()).data.flatWorkspaceMemberMaps;

    for (const hash of ['members:one', 'members:two']) {
      redisHashes.set(redisKey, hash);
      const { data, hashes } = await read();
      expect(data.flatWorkspaceMemberMaps).toBe(identities);
      expect(hashes.flatWorkspaceMemberMaps).toBe(hash);
    }

    redisHashes.set(redisKey, 'other');
    expect((await read()).data.flatWorkspaceMemberMaps).not.toBe(identities);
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
});

const isHashOnlyRequest = (keys: string[]) =>
  keys.every((key) => key.endsWith(':hash'));
