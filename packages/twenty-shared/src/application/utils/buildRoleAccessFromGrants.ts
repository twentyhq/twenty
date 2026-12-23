import { type RoleAccess } from '@/application/roleAccessType';
import { type RolePermissionGrants } from '@/application/rolePermissionGrantsSchema';

// Grants name what they allow, so an unset switch is denied
export const buildRoleAccessFromGrants = ({
  grants,
  source,
}: {
  grants: Pick<
    RolePermissionGrants,
    | 'canUpdateAllSettings'
    | 'canAccessAllTools'
    | 'canAccessAllApplications'
    | 'applicationPermissions'
    | 'permissionFlagUniversalIdentifiers'
  >;
  source: RoleAccess['source'];
}): RoleAccess => ({
  source,
  canUpdateAllSettings: grants.canUpdateAllSettings ?? false,
  canAccessAllTools: grants.canAccessAllTools ?? false,
  canAccessAllApplications: grants.canAccessAllApplications ?? false,
  permissionFlagUniversalIdentifiers:
    grants.permissionFlagUniversalIdentifiers ?? [],
  applicationAccessByUniversalIdentifier: Object.fromEntries(
    (grants.applicationPermissions ?? []).map(
      ({ applicationUniversalIdentifier, ...applicationAccess }) => [
        applicationUniversalIdentifier,
        applicationAccess,
      ],
    ),
  ),
});
