import {
  isTwentyPermissionFlagGrantedByRoleAccess,
  type RoleAccess,
  type TwentyPermissionFlag,
} from 'twenty-shared/application';

import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';

export const findUserWorkspaceIdsWithPermissionFlags = ({
  permissionFlags,
  roleIdsByTarget,
  rolesAccess,
}: {
  permissionFlags: TwentyPermissionFlag[];
  roleIdsByTarget: Pick<RoleIdsByTarget, 'userWorkspaceId'>;
  rolesAccess: Record<string, RoleAccess>;
}): Set<string> =>
  new Set(
    Object.entries(roleIdsByTarget.userWorkspaceId)
      .filter(([, roleIds = []]) =>
        permissionFlags.every((permissionFlag) =>
          roleIds.some((roleId) =>
            isTwentyPermissionFlagGrantedByRoleAccess({
              roleAccess: rolesAccess[roleId] ?? MISSING_ROLE_ACCESS,
              permissionFlag,
            }),
          ),
        ),
      )
      .map(([userWorkspaceId]) => userWorkspaceId),
  );
