import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

export const getCoreAgentEnabledToolFlags = ({
  role,
  toolFlagUniversalIdentifiers,
}: {
  role:
    | Pick<RoleWithPartialMembers, 'canAccessAllTools' | 'permissionFlags'>
    | undefined;
  toolFlagUniversalIdentifiers: string[];
}): string[] => {
  if (role?.canAccessAllTools) {
    return toolFlagUniversalIdentifiers;
  }

  return (role?.permissionFlags ?? [])
    .map(
      ({ permissionFlagUniversalIdentifier }) =>
        permissionFlagUniversalIdentifier,
    )
    .filter((permissionFlagUniversalIdentifier) =>
      toolFlagUniversalIdentifiers.includes(permissionFlagUniversalIdentifier),
    );
};
