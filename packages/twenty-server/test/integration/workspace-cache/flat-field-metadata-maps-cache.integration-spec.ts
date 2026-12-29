import omit from 'lodash.omit';
import { isDefined } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getWorkspaceCacheDataKey } from 'test/integration/workspace-cache/utils/get-workspace-cache-data-key.util';

import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { type CompactFlatFieldMetadataMaps } from 'src/engine/metadata-modules/flat-field-metadata/types/compact-flat-field-metadata-maps.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type VersionedCacheData } from 'src/engine/workspace-cache/types/versioned-cache-data.type';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

describe('Flat field metadata maps cache', () => {
  let workspaceCacheService: WorkspaceCacheService;
  let cacheStorage: CacheStorageService;
  let dataKey: string;

  const getFlatFieldMetadataMaps = async () => {
    const { flatFieldMetadataMaps } =
      await workspaceCacheService.getOrRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatFieldMetadataMaps',
      ]);

    return flatFieldMetadataMaps;
  };

  beforeAll(() => {
    workspaceCacheService = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );
    cacheStorage = global.app.get<CacheStorageService>(
      CacheStorageNamespace.EngineWorkspace,
    );
    dataKey = getWorkspaceCacheDataKey({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      cacheKeyName: 'flatFieldMetadataMaps',
    });
  });

  afterAll(async () => {
    await workspaceCacheService.invalidateAndRecompute(
      SEED_APPLE_WORKSPACE_ID,
      ['flatFieldMetadataMaps'],
    );
  });

  it('rebuilds an entry cached before isSearchable existed', async () => {
    await workspaceCacheService.invalidateAndRecompute(
      SEED_APPLE_WORKSPACE_ID,
      ['flatFieldMetadataMaps'],
    );

    const flatFieldMetadataMaps = await getFlatFieldMetadataMaps();
    const cachedEntry =
      await cacheStorage.get<VersionedCacheData<CompactFlatFieldMetadataMaps>>(
        dataKey,
      );

    if (!isDefined(cachedEntry)) {
      throw new Error('flatFieldMetadataMaps is not cached');
    }

    await cacheStorage.set(dataKey, {
      hash: cachedEntry.hash,
      data: {
        ...cachedEntry.data,
        byUniversalIdentifier: Object.fromEntries(
          Object.entries(cachedEntry.data.byUniversalIdentifier).map(
            ([universalIdentifier, compactFlatFieldMetadata]) => [
              universalIdentifier,
              omit(compactFlatFieldMetadata, 'isSearchable'),
            ],
          ),
        ),
      },
    });
    await workspaceCacheService.evictWorkspaceFromLocalCache(
      SEED_APPLE_WORKSPACE_ID,
    );

    expect(await getFlatFieldMetadataMaps()).toEqual(flatFieldMetadataMaps);
    expect(await cacheStorage.get(dataKey)).toEqual(cachedEntry);
  });
});
