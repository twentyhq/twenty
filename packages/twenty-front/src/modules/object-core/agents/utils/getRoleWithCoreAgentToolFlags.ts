import { v4 } from 'uuid';

import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

export const getRoleWithCoreAgentToolFlags = ({
  role,
  toolFlagUniversalIdentifiers,
  enabledToolFlagUniversalIdentifiers,
}: {
  role: RoleWithPartialMembers;
  toolFlagUniversalIdentifiers: string[];
  enabledToolFlagUniversalIdentifiers: string[];
}): RoleWithPartialMembers => {
  const permissionFlags = role.permissionFlags ?? [];

  return {
    ...role,
    canAccessAllTools:
      role.canAccessAllTools &&
      toolFlagUniversalIdentifiers.every((toolFlagUniversalIdentifier) =>
        enabledToolFlagUniversalIdentifiers.includes(
          toolFlagUniversalIdentifier,
        ),
      ),
    permissionFlags: [
      ...permissionFlags.filter(
        ({ permissionFlagUniversalIdentifier }) =>
          !toolFlagUniversalIdentifiers.includes(
            permissionFlagUniversalIdentifier,
          ) ||
          enabledToolFlagUniversalIdentifiers.includes(
            permissionFlagUniversalIdentifier,
          ),
      ),
      ...enabledToolFlagUniversalIdentifiers
        .filter(
          (toolFlagUniversalIdentifier) =>
            !permissionFlags.some(
              ({ permissionFlagUniversalIdentifier }) =>
                permissionFlagUniversalIdentifier ===
                toolFlagUniversalIdentifier,
            ),
        )
        .map((toolFlagUniversalIdentifier) => ({
          id: v4(),
          permissionFlagUniversalIdentifier: toolFlagUniversalIdentifier,
          roleId: role.id,
        })),
    ],
  };
};
