import {
  REMOVED_WORKSPACE_CACHE_KEY_NAMES,
  type RemovedWorkspaceCacheKeyName,
} from 'src/engine/workspace-cache/types/workspace-cache-key.type';

export const isRemovedWorkspaceCacheKeyName = (
  cacheKeyName: string,
): cacheKeyName is RemovedWorkspaceCacheKeyName =>
  REMOVED_WORKSPACE_CACHE_KEY_NAMES.some(
    (removedCacheKeyName) => removedCacheKeyName === cacheKeyName,
  );
