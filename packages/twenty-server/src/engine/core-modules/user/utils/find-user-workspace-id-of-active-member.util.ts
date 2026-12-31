import { isDefined } from 'twenty-shared/utils';

import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';

export const findUserWorkspaceIdOfActiveMember = ({
  workspaceMemberId,
  flatWorkspaceMemberMaps,
}: {
  workspaceMemberId: string;
  flatWorkspaceMemberMaps: Pick<
    FlatWorkspaceMemberMaps,
    'byId' | 'userWorkspaceIdByUserId'
  >;
}): string | undefined => {
  const member = flatWorkspaceMemberMaps.byId[workspaceMemberId];

  return isDefined(member) && !isDefined(member.deletedAt)
    ? flatWorkspaceMemberMaps.userWorkspaceIdByUserId[member.userId]
    : undefined;
};
