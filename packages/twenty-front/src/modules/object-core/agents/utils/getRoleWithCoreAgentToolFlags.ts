import { type RoleManifest } from 'twenty-shared/application';

import { getRoleWithPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleWithPermissionFlags';

export const getRoleWithCoreAgentToolFlags = ({
  role,
  toolFlagUniversalIdentifiers,
  enabledToolFlagUniversalIdentifiers,
}: {
  role: RoleManifest;
  toolFlagUniversalIdentifiers: string[];
  enabledToolFlagUniversalIdentifiers: string[];
}): RoleManifest =>
  getRoleWithPermissionFlags({
    role: {
      ...role,
      canAccessAllTools:
        (role.canAccessAllTools ?? false) &&
        toolFlagUniversalIdentifiers.every((toolFlagUniversalIdentifier) =>
          enabledToolFlagUniversalIdentifiers.includes(
            toolFlagUniversalIdentifier,
          ),
        ),
    },
    changeableUniversalIdentifiers: toolFlagUniversalIdentifiers,
    grantedUniversalIdentifiers: enabledToolFlagUniversalIdentifiers,
  });
