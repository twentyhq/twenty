import { type RolePermissionGrants } from 'twenty-shared/application';

import { getRoleWithPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleWithPermissionFlags';

export const getGrantsWithToolFlags = <
  TGrants extends Pick<
    RolePermissionGrants,
    'canAccessAllTools' | 'permissionFlagUniversalIdentifiers'
  >,
>({
  grants,
  toolFlagUniversalIdentifiers,
  grantedToolFlagUniversalIdentifiers,
}: {
  grants: TGrants;
  toolFlagUniversalIdentifiers: string[];
  grantedToolFlagUniversalIdentifiers: string[];
}): TGrants =>
  getRoleWithPermissionFlags({
    role: {
      ...grants,
      canAccessAllTools:
        (grants.canAccessAllTools ?? false) &&
        toolFlagUniversalIdentifiers.every((toolFlagUniversalIdentifier) =>
          grantedToolFlagUniversalIdentifiers.includes(
            toolFlagUniversalIdentifier,
          ),
        ),
    },
    changeableUniversalIdentifiers: toolFlagUniversalIdentifiers,
    grantedUniversalIdentifiers: grantedToolFlagUniversalIdentifiers,
  });
