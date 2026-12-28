/* @license Enterprise */

import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';

export const findWorkspaceMemberRoleIds = ({
  userWorkspaceId,
  roleIdsByTarget,
}: {
  userWorkspaceId: string;
  roleIdsByTarget: Pick<RoleIdsByTarget, 'userWorkspaceId'>;
}): string[] => roleIdsByTarget.userWorkspaceId[userWorkspaceId] ?? [];
