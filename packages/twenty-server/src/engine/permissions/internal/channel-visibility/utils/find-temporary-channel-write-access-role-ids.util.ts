import { type TemporaryChannelWriteAccess } from 'src/engine/permissions/internal/channel-visibility/types/temporary-channel-write-access.type';
import { type PermissionsMainPrincipalWithRole } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

// TODO(@charlesBochet): remove after 2026-12-27. Temporary channel write access for API keys, only to unblock customers who reported broken links, merges and deletes
export const findTemporaryChannelWriteAccessRoleIds = ({
  mainPrincipal,
  temporaryChannelWriteAccess,
}: {
  mainPrincipal: PermissionsMainPrincipalWithRole;
  temporaryChannelWriteAccess: Pick<
    TemporaryChannelWriteAccess,
    'adminRoleId' | 'apiKeysBaseAccessRoleId'
  >;
}): string[] => {
  const { adminRoleId, apiKeysBaseAccessRoleId } = temporaryChannelWriteAccess;

  return mainPrincipal.type === 'apiKey' &&
    mainPrincipal.roleIds.includes(apiKeysBaseAccessRoleId) &&
    mainPrincipal.roleIds.includes(adminRoleId)
    ? [adminRoleId]
    : [];
};
