import { type WorkspaceCacheOrDerivedCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

export type WorkspaceMigrationBuilderAdditionalCacheDataMaps = Pick<
  WorkspaceCacheOrDerivedCacheDataMap,
  'featureFlagsMap' | 'billingEntitlements'
> &
  Partial<
    Pick<
      WorkspaceCacheOrDerivedCacheDataMap,
      'sharedItemUniversalIdentifiersByRoleId' | 'roleIdsByTarget'
    >
  >;
