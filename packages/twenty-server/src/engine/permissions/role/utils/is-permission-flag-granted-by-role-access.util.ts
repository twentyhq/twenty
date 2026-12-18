import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type PermissionFlagReference } from 'src/engine/permissions/role/types/permission-flag-reference.type';
import { type RoleAccess } from 'src/engine/permissions/role/types/role-access.type';
import { hasRoleWideAccessToPermissionFlag } from 'src/engine/permissions/role/utils/has-role-wide-access-to-permission-flag.util';

// role-wide switches cover Twenty's own flags only; an application's flags come with its entry, or canAccessAllApplications without one
export const isPermissionFlagGrantedByRoleAccess = ({
  roleAccess,
  permissionFlag,
}: {
  roleAccess: RoleAccess;
  permissionFlag: PermissionFlagReference;
}): boolean => {
  if (
    roleAccess.hasExplicitPermissionFlag(permissionFlag.universalIdentifier)
  ) {
    return true;
  }

  if (
    permissionFlag.applicationUniversalIdentifier ===
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
  ) {
    return hasRoleWideAccessToPermissionFlag({
      role: roleAccess,
      permissionType: permissionFlag.permissionType,
    });
  }

  const applicationPermission = roleAccess.findApplicationPermission(
    permissionFlag.applicationUniversalIdentifier,
  );

  return isDefined(applicationPermission)
    ? applicationPermission.canAccessApplication &&
        applicationPermission.canAccessAllPermissionFlags
    : roleAccess.canAccessAllApplications;
};
