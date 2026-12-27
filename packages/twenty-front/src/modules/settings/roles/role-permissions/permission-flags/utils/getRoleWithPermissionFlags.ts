import { type RoleManifest } from 'twenty-shared/application';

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
