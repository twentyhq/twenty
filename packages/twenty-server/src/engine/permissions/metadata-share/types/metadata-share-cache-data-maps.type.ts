/* @license Enterprise */

import { type WorkspaceCacheOrDerivedCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

export type MetadataShareCacheDataMaps = Pick<
  WorkspaceCacheOrDerivedCacheDataMap,
  'featureFlagsMap'
> &
  Partial<
    Pick<
      WorkspaceCacheOrDerivedCacheDataMap,
      'sharedItemUniversalIdentifiersByRoleId' | 'roleIdsByTarget'
    >
  >;
