import { REMOVED_WORKSPACE_CACHE_KEY_NAMES } from 'src/engine/workspace-cache/constants/removed-workspace-cache-key-names.constant';
import {
  type RemovedWorkspaceCacheKeyName,
  type WorkspaceCacheOrDerivedCacheKeyName,
} from 'src/engine/workspace-cache/types/workspace-cache-key.type';

export const isRemovedWorkspaceCacheKeyName = (
  cacheKeyName:
    | WorkspaceCacheOrDerivedCacheKeyName
    | RemovedWorkspaceCacheKeyName,
): cacheKeyName is RemovedWorkspaceCacheKeyName =>
  Object.prototype.hasOwnProperty.call(
    REMOVED_WORKSPACE_CACHE_KEY_NAMES,
    cacheKeyName,
  );
