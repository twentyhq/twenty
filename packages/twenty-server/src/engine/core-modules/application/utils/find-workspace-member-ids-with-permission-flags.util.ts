import { type PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';

export const findWorkspaceMemberIdsWithPermissionFlags = async ({
  workspaceMembers,
  userWorkspaceIdByUserId,
  permissionFlags,
  userWorkspaceHasPermissionFlag,
}: {
  workspaceMembers: Pick<FlatWorkspaceMember, 'id' | 'userId'>[];
  userWorkspaceIdByUserId: Partial<Record<string, string>>;
  permissionFlags: PermissionFlagType[];
  userWorkspaceHasPermissionFlag: (args: {
    userWorkspaceId: string;
    permissionFlag: PermissionFlagType;
  }) => Promise<boolean>;
}): Promise<string[]> => {
  const workspaceMemberIds = await Promise.all(
    workspaceMembers.map(async ({ id, userId }) => {
      const userWorkspaceId = userWorkspaceIdByUserId[userId];

      if (!isDefined(userWorkspaceId)) {
        return null;
      }

      const flagChecks = await Promise.all(
        permissionFlags.map((permissionFlag) =>
          userWorkspaceHasPermissionFlag({ userWorkspaceId, permissionFlag }),
        ),
      );

      return flagChecks.every(Boolean) ? id : null;
    }),
  );

  return workspaceMemberIds.filter(isDefined);
};
