import { type FlatRoleApplicationMaps } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application-maps.type';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { findFlatRoleApplicationPermission } from 'src/engine/metadata-modules/flat-role/utils/find-flat-role-application-permission.util';
import { flatRoleHasPermissionFlag } from 'src/engine/metadata-modules/flat-role/utils/flat-role-has-permission-flag.util';
import { type PermissionFlagReference } from 'src/engine/permissions/role/types/permission-flag-reference.type';
import { isPermissionFlagGrantedByRoleAccess } from 'src/engine/permissions/role/utils/is-permission-flag-granted-by-role-access.util';

export const isPermissionFlagGrantedToFlatRole = ({
  flatRole,
  permissionFlag,
  flatRolePermissionFlagMaps,
  flatRoleApplicationMaps,
}: {
  flatRole: FlatRole;
  permissionFlag: PermissionFlagReference;
  flatRolePermissionFlagMaps: FlatRolePermissionFlagMaps;
  flatRoleApplicationMaps: FlatRoleApplicationMaps;
}): boolean =>
  isPermissionFlagGrantedByRoleAccess({
    roleAccess: {
      canUpdateAllSettings: flatRole.canUpdateAllSettings,
      canAccessAllTools: flatRole.canAccessAllTools,
      canAccessAllApplications: flatRole.canAccessAllApplications,
      hasExplicitPermissionFlag: (permissionFlagUniversalIdentifier) =>
        flatRoleHasPermissionFlag({
          flatRole,
          permissionFlagUniversalIdentifier,
          flatRolePermissionFlagMaps,
        }),
      findApplicationPermission: (applicationUniversalIdentifier) =>
        findFlatRoleApplicationPermission({
          flatRole,
          applicationUniversalIdentifier,
          flatRoleApplicationMaps,
        }),
    },
    permissionFlag,
  });
