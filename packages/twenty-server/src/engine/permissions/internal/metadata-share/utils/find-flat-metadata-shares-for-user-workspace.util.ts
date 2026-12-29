/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type FlatMetadataShare } from 'src/engine/core-modules/metadata-share/types/flat-metadata-share.type';
import { type FlatMetadataShareMaps } from 'src/engine/core-modules/metadata-share/types/flat-metadata-share-maps.type';
import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';

export const findFlatMetadataSharesForUserWorkspace = ({
  userWorkspaceId,
  flatMetadataShareMaps,
  roleIdsByTarget,
}: {
  userWorkspaceId: string;
  flatMetadataShareMaps: FlatMetadataShareMaps;
  roleIdsByTarget: Pick<RoleIdsByTarget, 'userWorkspaceId'>;
}): FlatMetadataShare[] =>
  [
    ...(flatMetadataShareMaps.idsBySharedWithUserWorkspaceId[userWorkspaceId] ??
      []),
    ...(roleIdsByTarget.userWorkspaceId[userWorkspaceId] ?? []).flatMap(
      (roleId) => flatMetadataShareMaps.idsBySharedWithRoleId[roleId] ?? [],
    ),
  ]
    .map(
      (flatMetadataShareId) => flatMetadataShareMaps.byId[flatMetadataShareId],
    )
    .filter(isDefined);
