/* @license Enterprise */

import { type TwentyPermissionFlag } from 'twenty-shared/application';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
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

export const findUniversalIdentifiersSharedWithCaller = ({
  permissionFlag,
  authContext,
  metadataShareCacheDataMaps: {
    featureFlagsMap,
    sharedItemUniversalIdentifiersByRoleId = {},
    roleIdsByTarget = createEmptyRoleIdsByTarget(),
  },
}: {
  permissionFlag: TwentyPermissionFlag;
  authContext: WorkspaceAuthContext | undefined;
  metadataShareCacheDataMaps: MetadataShareCacheDataMaps;
}): ReadonlySet<string> => {
  if (
    !isDefined(authContext) ||
    !isUserAuthContext(authContext) ||
    !featureFlagsMap[FeatureFlagKey.IS_METADATA_SHARING_ENABLED]
  ) {
    return new Set();
  }

  const roleIds =
    roleIdsByTarget.userWorkspaceId[authContext.userWorkspaceId] ?? [];

  return new Set(
    roleIds.flatMap(
      (roleId) =>
        sharedItemUniversalIdentifiersByRoleId[roleId]?.[
          TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[permissionFlag]
        ] ?? [],
    ),
  );
};
