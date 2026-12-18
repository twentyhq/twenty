import { type ApplicationGrants } from 'src/engine/permissions/role/types/application-grants.type';
import { type PermissionFlagGrants } from 'src/engine/permissions/role/types/permission-flag-grants.type';
import { type RoleAccess } from 'src/engine/permissions/role/types/role-access.type';
import { findApplicationPermissionInGrants } from 'src/engine/permissions/role/utils/find-application-permission-in-grants.util';

export const buildGrantsRoleAccess = ({
  permissionFlagGrants,
  applicationGrants,
}: {
  permissionFlagGrants: PermissionFlagGrants;
  applicationGrants: ApplicationGrants;
}): RoleAccess => {
  const permissionFlagUniversalIdentifiers = new Set(
    permissionFlagGrants.permissionFlagUniversalIdentifiers,
  );

  return {
    canUpdateAllSettings: permissionFlagGrants.canUpdateAllSettings,
    canAccessAllTools: permissionFlagGrants.canAccessAllTools,
    canAccessAllApplications: applicationGrants.canAccessAllApplications,
    hasExplicitPermissionFlag: (permissionFlagUniversalIdentifier) =>
      permissionFlagUniversalIdentifiers.has(permissionFlagUniversalIdentifier),
    findApplicationPermission: (applicationUniversalIdentifier) =>
      findApplicationPermissionInGrants({
        applicationGrants,
        applicationUniversalIdentifier,
      }),
  };
};
