import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';

export const getRequiredPermissionFlagUniversalIdentifiers = (
  applicationGrantConstraints: ApplicationGrantConstraints | undefined,
): string[] => {
  const grantedUniversalIdentifiers =
    applicationGrantConstraints?.grantedRole
      .permissionFlagUniversalIdentifiers ?? [];

  return (
    applicationGrantConstraints?.requestedRole
      .permissionFlagUniversalIdentifiers ?? []
  ).filter((universalIdentifier) =>
    grantedUniversalIdentifiers.includes(universalIdentifier),
  );
};
