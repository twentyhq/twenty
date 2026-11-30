import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import { type RolesReadingAllRecordsDTO } from 'src/engine/permissions/channel-visibility/dtos/roles-reading-all-records.dto';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const computeRolesReadingAllRecords = ({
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
}): RolesReadingAllRecordsDTO => {
  const rolesReadingAllRecords = flatRoles.filter(
    ({ id, canBeAssignedToUsers }) =>
      canBeAssignedToUsers &&
      rolesPermissions[id]?.objects[objectMetadataId]?.canReadAllRecords,
  );
  const isAdminRoleIncluded = rolesReadingAllRecords.some(
    ({ universalIdentifier }) =>
      universalIdentifier === ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
  );

  return {
    isAdminRoleIncluded,
    otherRoleCount:
      rolesReadingAllRecords.length - (isAdminRoleIncluded ? 1 : 0),
  };
};
