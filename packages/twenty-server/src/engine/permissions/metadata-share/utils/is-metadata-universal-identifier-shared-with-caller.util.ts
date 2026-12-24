/* @license Enterprise */

import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { findFlatMetadataSharesForUserWorkspace } from 'src/engine/permissions/internal/metadata-share/utils/find-flat-metadata-shares-for-user-workspace.util';
import { type WorkspaceCacheOrDerivedCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

export type MetadataShareCacheDataMaps = Pick<
  WorkspaceCacheOrDerivedCacheDataMap,
  'featureFlagsMap'
> &
  Partial<
    Pick<
      WorkspaceCacheOrDerivedCacheDataMap,
      'flatMetadataShareMaps' | 'roleIdsByTarget'
    >
  >;

export const isMetadataUniversalIdentifierSharedWithCaller = ({
  metadataName,
  metadataUniversalIdentifier,
  authContext,
  metadataShareCacheDataMaps: {
    featureFlagsMap,
    flatMetadataShareMaps,
    roleIdsByTarget = createEmptyRoleIdsByTarget(),
  },
}: {
  metadataName: string;
  metadataUniversalIdentifier: string;
  authContext: WorkspaceAuthContext;
  metadataShareCacheDataMaps: MetadataShareCacheDataMaps;
}): boolean => {
  if (
    !isUserAuthContext(authContext) ||
    !featureFlagsMap[FeatureFlagKey.IS_METADATA_SHARING_ENABLED] ||
    !isDefined(flatMetadataShareMaps)
  ) {
    return false;
  }

  return findFlatMetadataSharesForUserWorkspace({
    userWorkspaceId: authContext.userWorkspaceId,
    flatMetadataShareMaps,
    roleIdsByTarget,
  }).some(
    (flatMetadataShare) =>
      flatMetadataShare.metadataName === metadataName &&
      flatMetadataShare.metadataUniversalIdentifier ===
        metadataUniversalIdentifier,
  );
};
