import { type WorkspaceDerivedCacheKeyName } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

export const WORKSPACE_DERIVED_CACHE_KEY_NAMES = {
  roleIdsByTarget: true,
  sharedItemUniversalIdentifiersByRoleId: true,
  graphQLResolverNameMap: true,
  objectIdByName: true,
  fieldIdByObjectIdAndName: true,
  coreWorkflowVersionsByCoreWorkflowId: true,
} as const satisfies Record<WorkspaceDerivedCacheKeyName, true>;
