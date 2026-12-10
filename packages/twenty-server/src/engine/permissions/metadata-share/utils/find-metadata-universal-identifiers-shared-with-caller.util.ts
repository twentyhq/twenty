/* @license Enterprise */

import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { findFlatMetadataSharesForUserWorkspace } from 'src/engine/permissions/metadata-share/utils/find-flat-metadata-shares-for-user-workspace.util';
import { type WorkspaceCacheOrDerivedCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

export type MetadataShareCacheDataMaps = Pick<
  WorkspaceCacheOrDerivedCacheDataMap,
  'featureFlagsMap'
> &
  Partial<
    Pick<
      WorkspaceCacheOrDerivedCacheDataMap,
      'flatMetadataShareMaps' | 'userWorkspaceRoleMap'
    >
  >;

export const findMetadataUniversalIdentifiersSharedWithCaller = ({
  metadataName,
  authContext,
  metadataShareCacheDataMaps: {
    featureFlagsMap,
    flatMetadataShareMaps,
    userWorkspaceRoleMap = {},
  },
}: {
  metadataName: string;
  authContext: WorkspaceAuthContext | undefined;
  metadataShareCacheDataMaps: MetadataShareCacheDataMaps;
}): Set<string> => {
  if (
    !isDefined(authContext) ||
    !isUserAuthContext(authContext) ||
    featureFlagsMap[FeatureFlagKey.IS_METADATA_SHARING_ENABLED] !== true ||
    !isDefined(flatMetadataShareMaps)
  ) {
    return new Set();
  }

  return new Set(
    findFlatMetadataSharesForUserWorkspace({
      userWorkspaceId: authContext.userWorkspaceId,
      flatMetadataShareMaps,
      userWorkspaceRoleMap,
    })
      .filter(
        (flatMetadataShare) => flatMetadataShare.metadataName === metadataName,
      )
      .map(
        (flatMetadataShare) => flatMetadataShare.metadataUniversalIdentifier,
      ),
  );
};
