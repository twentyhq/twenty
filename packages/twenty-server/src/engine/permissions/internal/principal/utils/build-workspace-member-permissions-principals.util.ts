/* @license Enterprise */

import { isNonEmptyArray } from 'twenty-shared/utils';

import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { findWorkspaceMemberRoleIds } from 'src/engine/permissions/internal/principal/utils/find-workspace-member-role-ids.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

export const buildWorkspaceMemberPermissionsPrincipals = ({
  workspaceId,
  userWorkspaceId,
  workspaceMemberId,
  roleIdsByTarget,
}: {
  workspaceId: string;
  userWorkspaceId: string;
  workspaceMemberId: string;
  roleIdsByTarget: Pick<RoleIdsByTarget, 'userWorkspaceId'>;
}): PermissionsPrincipalsWithRolesContext | undefined => {
  const roleIds = findWorkspaceMemberRoleIds({
    userWorkspaceId,
    roleIdsByTarget,
  });

  return isNonEmptyArray(roleIds)
    ? {
        workspaceId,
        mainPrincipal: {
          type: 'workspaceMember',
          userWorkspaceId,
          workspaceMemberId,
          roleIds,
        },
        applicationPrincipal: { type: 'customApplication' },
      }
    : undefined;
};
