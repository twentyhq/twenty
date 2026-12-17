import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { flatRoleHasPermissionFlag } from 'src/engine/metadata-modules/flat-role/utils/flat-role-has-permission-flag.util';
import { type PermissionFlagReference } from 'src/engine/permissions/role/types/permission-flag-reference.type';
import { hasRoleWideAccessToPermissionFlag } from 'src/engine/permissions/role/utils/has-role-wide-access-to-permission-flag.util';

export const isPermissionFlagGrantedToFlatRole = ({
  flatRole,
  permissionFlag,
  flatRolePermissionFlagMaps,
}: {
  flatRole: FlatRole;
  permissionFlag: PermissionFlagReference;
  flatRolePermissionFlagMaps: FlatRolePermissionFlagMaps;
}): boolean =>
  hasRoleWideAccessToPermissionFlag({
    role: flatRole,
    permissionType: permissionFlag.permissionType,
  }) ||
  flatRoleHasPermissionFlag({
    flatRole,
    permissionFlagUniversalIdentifier: permissionFlag.universalIdentifier,
    flatRolePermissionFlagMaps,
  });
