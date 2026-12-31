/* @license Enterprise */

import { type TwentyPermissionFlag } from 'twenty-shared/application';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type MetadataShareCacheDataMaps } from 'src/engine/permissions/metadata-share/types/metadata-share-cache-data-maps.type';
import { findSharedItemsForUserWorkspace } from 'src/engine/permissions/metadata-share/utils/find-shared-items-for-user-workspace.util';

export const findUniversalIdentifiersSharedWithCaller = ({
  permissionFlag,
  authContext,
  metadataShareCacheDataMaps,
}: {
  permissionFlag: TwentyPermissionFlag;
  authContext: WorkspaceAuthContext | undefined;
  metadataShareCacheDataMaps: MetadataShareCacheDataMaps;
}): ReadonlySet<string> => {
  if (!isDefined(authContext) || !isUserAuthContext(authContext)) {
    return new Set();
  }

  return new Set(
    findSharedItemsForUserWorkspace({
      userWorkspaceId: authContext.userWorkspaceId,
      metadataShareCacheDataMaps,
    }).flatMap(
      (sharedItems) =>
        sharedItems[
          TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[permissionFlag]
        ] ?? [],
    ),
  );
};
