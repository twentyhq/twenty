import { type RoleManifest } from 'twenty-shared/application';

// Grants exactly the given flags among the changeable ones and keeps every other flag of the role
export const getRoleWithPermissionFlags = ({
  role,
  changeableUniversalIdentifiers,
  grantedUniversalIdentifiers,
}: {
  role: RoleManifest;
  changeableUniversalIdentifiers: string[];
  grantedUniversalIdentifiers: string[];
}): RoleManifest => ({
  ...role,
  permissionFlagUniversalIdentifiers: [
    ...(role.permissionFlagUniversalIdentifiers ?? []).filter(
      (universalIdentifier) =>
        !changeableUniversalIdentifiers.includes(universalIdentifier),
    ),
    ...changeableUniversalIdentifiers.filter((universalIdentifier) =>
      grantedUniversalIdentifiers.includes(universalIdentifier),
    ),
  ],
});
