import { type RolePermissionGrants } from 'twenty-shared/application';

export const getRoleWithPermissionFlags = <
  TRole extends Pick<
    RolePermissionGrants,
    'permissionFlagUniversalIdentifiers'
  >,
>({
  role,
  changeableUniversalIdentifiers,
  grantedUniversalIdentifiers,
}: {
  role: TRole;
  changeableUniversalIdentifiers: string[];
  grantedUniversalIdentifiers: string[];
}): TRole => ({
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
