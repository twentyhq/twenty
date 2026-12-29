import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceCacheStorageService } from 'src/engine/workspace-cache-storage/workspace-cache-storage.service';

describe('WorkspaceCacheStorageService', () => {
  it('does not share type definitions between releases', async () => {
    const redis = new Map<string, unknown>();
    const cacheStorage = {
      get: async (key: string) => redis.get(key),
      set: async (key: string, value: unknown) => redis.set(key, value),
    } as unknown as CacheStorageService;
    const createService = (release: string) =>
      new WorkspaceCacheStorageService(cacheStorage, {
        get: () => release,
      } as unknown as TwentyConfigService);

    await createService('2.76.0').setGraphQLTypeDefs(
      'workspace-id',
      'hash',
      'type Old',
    );

    expect(
      await createService('2.77.0').getGraphQLTypeDefs('workspace-id', 'hash'),
    ).toBeUndefined();
    expect(
      await createService('2.76.0').getGraphQLTypeDefs('workspace-id', 'hash'),
    ).toBe('type Old');
  });
});
