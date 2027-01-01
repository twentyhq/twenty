import {
  type DeclaredRoleGrants,
  type RolePermissionGrants,
} from 'twenty-shared/application';

export type ApplicationGrantRolePermissionsComparison = {
  requestedPermissions: DeclaredRoleGrants;
  grantPermissions: RolePermissionGrants;
  ownObjectUniversalIdentifiers: ReadonlySet<string>;
  ownApplicationUniversalIdentifier: string;
};
