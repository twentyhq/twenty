import { isDefined } from 'twenty-shared/utils';

import { type TemporaryChannelWriteAccess } from 'src/engine/permissions/internal/channel-visibility/types/temporary-channel-write-access.type';
import { type PermissionsMainPrincipalWithRole } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

// TODO(@charlesBochet): remove after 2026-12-27. Temporary channel write access for admins and API keys, only to unblock customers who reported broken links, merges and deletes
export const findTemporaryChannelWriteAccessRoleIds = ({
  mainPrincipal,
  temporaryChannelWriteAccess,
}: {
  mainPrincipal: PermissionsMainPrincipalWithRole;
  temporaryChannelWriteAccess: Pick<
    TemporaryChannelWriteAccess,
    'adminRoleId' | 'isRestoredForAdminMembers' | 'apiKeysBaseAccessRoleId'
  >;
}): string[] => {
  const { adminRoleId, isRestoredForAdminMembers, apiKeysBaseAccessRoleId } =
    temporaryChannelWriteAccess;

  const isRestored =
    mainPrincipal.type === 'apiKey'
      ? isDefined(apiKeysBaseAccessRoleId) &&
        mainPrincipal.roleIds.includes(apiKeysBaseAccessRoleId)
      : isRestoredForAdminMembers;

  return isRestored && mainPrincipal.roleIds.includes(adminRoleId)
    ? [adminRoleId]
    : [];
};
