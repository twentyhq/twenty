import { isDefined } from 'twenty-shared/utils';

import { type TemporaryChannelWriteAccess } from 'src/engine/permissions/channel-visibility/types/temporary-channel-write-access.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { getPermissionsPrincipalsMainRoleIds } from 'src/engine/permissions/principal/utils/get-permissions-principals-main-role-ids.util';

// TODO(@charlesBochet): remove after 2026-12-27. Temporary channel write access for admins and API keys, only to unblock customers who reported broken links, merges and deletes
export const findTemporaryChannelWriteAccessRoleIds = ({
  principals,
  temporaryChannelWriteAccess,
}: {
  principals: Pick<
    PermissionsPrincipalsWithRolesContext,
    'mainPrincipal' | 'applicationPrincipal'
  >;
  temporaryChannelWriteAccess: Pick<
    TemporaryChannelWriteAccess,
    'adminRoleId' | 'isRestoredForAdminMembers' | 'apiKeysBaseAccessRoleId'
  >;
}): string[] => {
  const { adminRoleId, isRestoredForAdminMembers, apiKeysBaseAccessRoleId } =
    temporaryChannelWriteAccess;
  const { mainPrincipal } = principals;

  const isRestored =
    mainPrincipal.type === 'apiKey'
      ? isDefined(apiKeysBaseAccessRoleId) &&
        mainPrincipal.roleIds.includes(apiKeysBaseAccessRoleId)
      : isRestoredForAdminMembers;

  return isRestored &&
    getPermissionsPrincipalsMainRoleIds(principals).includes(adminRoleId)
    ? [adminRoleId]
    : [];
};
