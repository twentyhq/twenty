/* @license Enterprise */

import { RecordSharePrincipalType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type MetadataShareEntity } from 'src/engine/core-modules/metadata-share/metadata-share.entity';
import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type RecordShare } from 'src/engine/permissions/internal/record-share/types/record-share.type';

export const resolveMetadataSharePrincipal = ({
  metadataShare: { sharedWithRoleId, sharedWithUserWorkspaceId },
  flatWorkspaceMemberMaps,
}: {
  metadataShare: Pick<
    MetadataShareEntity,
    'sharedWithRoleId' | 'sharedWithUserWorkspaceId'
  >;
  flatWorkspaceMemberMaps: Pick<FlatWorkspaceMemberMaps, 'idByUserWorkspaceId'>;
}): Pick<RecordShare, 'principalType' | 'principalId'> | undefined => {
  if (isDefined(sharedWithRoleId)) {
    return {
      principalType: RecordSharePrincipalType.ROLE,
      principalId: sharedWithRoleId,
    };
  }

  const workspaceMemberId = isDefined(sharedWithUserWorkspaceId)
    ? flatWorkspaceMemberMaps.idByUserWorkspaceId[sharedWithUserWorkspaceId]
    : undefined;

  return isDefined(workspaceMemberId)
    ? {
        principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
        principalId: workspaceMemberId,
      }
    : undefined;
};
