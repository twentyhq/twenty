/* @license Enterprise */

import groupBy from 'lodash.groupby';
import { RecordSharePrincipalType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatRoleTargetMaps } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target-maps.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type MetadataShareDTO } from 'src/engine/permissions/internal/metadata-share/dtos/metadata-sharing.dto';
import { findMetadataShareAccessLevel } from 'src/engine/permissions/internal/metadata-share/utils/find-metadata-share-access-level.util';
import { type ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { findPrincipalBaseAccessRoleUserWorkspaceId } from 'src/engine/permissions/principal-base-access-role/utils/find-principal-base-access-role-user-workspace-id.util';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';

export const buildMetadataShares = ({
  metadataName,
  flatRolePermissionFlags,
  flatRoleMaps,
  flatRoleTargetMaps,
  flatWorkspaceMemberMaps,
}: {
  metadataName: ShareableMetadataName;
  flatRolePermissionFlags: FlatRolePermissionFlag[];
  flatRoleMaps: FlatRoleMaps;
  flatRoleTargetMaps: Pick<FlatRoleTargetMaps, 'byUniversalIdentifier'>;
  flatWorkspaceMemberMaps: Pick<FlatWorkspaceMemberMaps, 'idByUserWorkspaceId'>;
}): MetadataShareDTO[] => {
  const flatRolePermissionFlagsByRoleId = groupBy(
    [...flatRolePermissionFlags].sort(
      (left, right) =>
        left.createdAt.localeCompare(right.createdAt) ||
        left.id.localeCompare(right.id),
    ),
    ({ roleId }) => roleId,
  );

  const findPrincipal = (
    roleId: string,
  ): Pick<MetadataShareDTO, 'principalType' | 'principalId'> | undefined => {
    const flatRole = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: roleId,
      flatEntityMaps: flatRoleMaps,
    });

    if (!isDefined(flatRole)) {
      return undefined;
    }

    if (!isPrincipalBaseAccessRole(flatRole)) {
      return {
        principalType: RecordSharePrincipalType.ROLE,
        principalId: roleId,
      };
    }

    const userWorkspaceId = findPrincipalBaseAccessRoleUserWorkspaceId({
      roleId,
      flatRoleTargetMaps,
    });
    const workspaceMemberId = isDefined(userWorkspaceId)
      ? flatWorkspaceMemberMaps.idByUserWorkspaceId[userWorkspaceId]
      : undefined;

    return isDefined(workspaceMemberId)
      ? {
          principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
          principalId: workspaceMemberId,
        }
      : undefined;
  };

  return Object.entries(flatRolePermissionFlagsByRoleId).flatMap(
    ([roleId, roleFlatRolePermissionFlags]) => {
      const principal = findPrincipal(roleId);
      const accessLevel = findMetadataShareAccessLevel({
        metadataName,
        permissionFlagUniversalIdentifiers: roleFlatRolePermissionFlags.map(
          ({ permissionFlagUniversalIdentifier }) =>
            permissionFlagUniversalIdentifier,
        ),
      });

      return isDefined(principal) && isDefined(accessLevel)
        ? [{ id: roleFlatRolePermissionFlags[0].id, ...principal, accessLevel }]
        : [];
    },
  );
};
