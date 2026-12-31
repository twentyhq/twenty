import { type RemovedWorkspaceCacheKeyName } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

// Upgrade commands of past versions still name these keys, and are never rewritten
export const REMOVED_WORKSPACE_CACHE_KEY_NAMES = {
  ORMEntityMetadatas: true,
  workflowAutomatedTriggerMaps: true,
} as const satisfies Record<RemovedWorkspaceCacheKeyName, true>;
