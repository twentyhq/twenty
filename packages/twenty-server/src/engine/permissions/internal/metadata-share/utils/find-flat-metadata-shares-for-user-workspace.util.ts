/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type FlatMetadataShare } from 'src/engine/core-modules/metadata-share/types/flat-metadata-share.type';
import { type FlatMetadataShareMaps } from 'src/engine/core-modules/metadata-share/types/flat-metadata-share-maps.type';
import { type UserWorkspaceRoleMap } from 'src/engine/metadata-modules/role-target/types/user-workspace-role-map.type';

export const findFlatMetadataSharesForUserWorkspace = ({
  userWorkspaceId,
  flatMetadataShareMaps,
  userWorkspaceRoleMap,
}: {
  userWorkspaceId: string;
  flatMetadataShareMaps: FlatMetadataShareMaps;
  userWorkspaceRoleMap: UserWorkspaceRoleMap;
}): FlatMetadataShare[] =>
  [
    ...(flatMetadataShareMaps.idsBySharedWithUserWorkspaceId[userWorkspaceId] ??
      []),
    ...(userWorkspaceRoleMap[userWorkspaceId] ?? []).flatMap(
      (roleId) => flatMetadataShareMaps.idsBySharedWithRoleId[roleId] ?? [],
    ),
  ]
    .map(
      (flatMetadataShareId) => flatMetadataShareMaps.byId[flatMetadataShareId],
    )
    .filter(isDefined);
