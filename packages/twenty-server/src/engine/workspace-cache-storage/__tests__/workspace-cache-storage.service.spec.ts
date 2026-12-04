import { Test, type TestingModule } from '@nestjs/testing';

import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceCacheStorageService } from 'src/engine/workspace-cache-storage/workspace-cache-storage.service';

const WORKSPACE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const APPLICATION_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const CACHE_STORAGE_TTL_SECONDS = 3600;

describe('WorkspaceCacheStorageService', () => {
  let service: WorkspaceCacheStorageService;
  let store: Map<string, unknown>;
  let cacheStorageService: {
    get: jest.Mock;
    set: jest.Mock;
    del: jest.Mock;
    flushByPattern: jest.Mock;
  };

  beforeEach(async () => {
    store = new Map();
    cacheStorageService = {
      get: jest.fn(async (key: string) => store.get(key)),
      set: jest.fn(async (key: string, value: unknown) => {
        store.set(key, value);
      }),
      del: jest.fn(),
      flushByPattern: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WorkspaceCacheStorageService,
        {
          provide: CacheStorageNamespace.EngineWorkspace,
          useValue: cacheStorageService,
        },
        {
          provide: TwentyConfigService,
          useValue: { get: jest.fn(() => CACHE_STORAGE_TTL_SECONDS) },
        },
      ],
    }).compile();

    service = module.get(WorkspaceCacheStorageService);
  });

  describe('GraphQL type defs', () => {
    it('should keep a single entry per workspace when the metadata hash changes', async () => {
      await service.setGraphQLTypeDefs(WORKSPACE_ID, 'hash-1', 'sdl-1');
      await service.setGraphQLTypeDefs(WORKSPACE_ID, 'hash-2', 'sdl-2');
      await service.setGraphQLTypeDefs(WORKSPACE_ID, 'hash-3', 'sdl-3');

      expect(store.size).toBe(1);
      expect(await service.getGraphQLTypeDefs(WORKSPACE_ID, 'hash-3')).toBe(
        'sdl-3',
      );
    });

    it('should miss when the cached entry was built from another hash', async () => {
      await service.setGraphQLTypeDefs(WORKSPACE_ID, 'hash-1', 'sdl-1');

      expect(
        await service.getGraphQLTypeDefs(WORKSPACE_ID, 'hash-2'),
      ).toBeUndefined();
    });

    it('should keep application-scoped entries separate from the workspace entry', async () => {
      await service.setGraphQLTypeDefs(WORKSPACE_ID, 'hash-1', 'workspace-sdl');
      await service.setGraphQLTypeDefs(
        WORKSPACE_ID,
        'hash-1',
        'application-sdl',
        APPLICATION_ID,
      );
      await service.setGraphQLTypeDefs(
        WORKSPACE_ID,
        'hash-2',
        'application-sdl-2',
        APPLICATION_ID,
      );

      expect(store.size).toBe(2);
      expect(await service.getGraphQLTypeDefs(WORKSPACE_ID, 'hash-1')).toBe(
        'workspace-sdl',
      );
      expect(
        await service.getGraphQLTypeDefs(
          WORKSPACE_ID,
          'hash-2',
          APPLICATION_ID,
        ),
      ).toBe('application-sdl-2');
    });

    it('should expire entries after the configured cache storage TTL', async () => {
      await service.setGraphQLTypeDefs(WORKSPACE_ID, 'hash-1', 'sdl-1');

      expect(cacheStorageService.set).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        CACHE_STORAGE_TTL_SECONDS * 1000,
      );
    });
  });

  describe('flush', () => {
    it('should remove workspace and application-scoped type defs', async () => {
      await service.flush(WORKSPACE_ID);

      expect(cacheStorageService.del).toHaveBeenCalledWith(
        `graphql:type-defs:${WORKSPACE_ID}`,
      );
      expect(cacheStorageService.flushByPattern).toHaveBeenCalledWith(
        `graphql:type-defs:${WORKSPACE_ID}:*`,
      );
    });
  });
});
