import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import { type ChannelVisibilityBypassingRolesDTO } from 'src/engine/permissions/internal/channel-visibility/dtos/channel-visibility-bypassing-roles.dto';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const computeRolesBypassingChannelVisibility = ({
  flatRoles,
  rolesPermissions,
  objectMetadataId,
}: {
  flatRoles: Pick<
    FlatRole,
    'id' | 'universalIdentifier' | 'canBeAssignedToUsers'
  >[];
  rolesPermissions: Record<string, RoleRecordsPermissions>;
  objectMetadataId: string;
}): ChannelVisibilityBypassingRolesDTO => {
  const rolesBypassingChannelVisibility = flatRoles.filter(
    ({ id, canBeAssignedToUsers }) =>
      canBeAssignedToUsers &&
      rolesPermissions[id]?.objects[objectMetadataId]?.canReadAllRecords,
  );
  const isAdminRoleIncluded = rolesBypassingChannelVisibility.some(
    ({ universalIdentifier }) =>
      universalIdentifier === ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
  );

  return {
    isAdminRoleIncluded,
    otherRoleCount:
      rolesBypassingChannelVisibility.length - (isAdminRoleIncluded ? 1 : 0),
  };
};
