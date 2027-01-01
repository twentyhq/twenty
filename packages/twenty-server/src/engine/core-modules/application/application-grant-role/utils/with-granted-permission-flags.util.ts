import { type DeclaredRoleGrants } from 'twenty-shared/application';

// Rebuilding a grant only looks at the flags of the request, which would drop those an admin added
export const withGrantedPermissionFlags = ({
  requestedPermissions,
  grantPermissions,
}: {
  requestedPermissions: DeclaredRoleGrants;
  grantPermissions: DeclaredRoleGrants;
}): DeclaredRoleGrants => ({
  ...requestedPermissions,
  permissionFlagUniversalIdentifiers: [
    ...new Set([
      ...(requestedPermissions.permissionFlagUniversalIdentifiers ?? []),
      ...(grantPermissions.permissionFlagUniversalIdentifiers ?? []),
    ]),
  ],
});
