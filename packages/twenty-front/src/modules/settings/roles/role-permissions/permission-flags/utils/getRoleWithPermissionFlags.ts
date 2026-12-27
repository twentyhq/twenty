import { type RoleManifest } from 'twenty-shared/application';

export const getRoleWithPermissionFlags = <
  TGrants extends Pick<RoleManifest, 'permissionFlagUniversalIdentifiers'>,
>({
  role,
  changeableUniversalIdentifiers,
  grantedUniversalIdentifiers,
}: {
  role: TGrants;
  changeableUniversalIdentifiers: string[];
  grantedUniversalIdentifiers: string[];
}): TGrants => ({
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
