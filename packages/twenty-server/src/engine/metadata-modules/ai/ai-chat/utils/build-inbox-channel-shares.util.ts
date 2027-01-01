import { PermissionFlagType } from 'twenty-shared/constants';
import {
  isTwentyPermissionFlagGrantedByRoleAccess,
  type RoleAccess,
} from 'twenty-shared/application';
import {
  RecordSharePrincipalType,
  RecordShareRowCause,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type InboxChannelShareDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-sharing.dto';
import { type FlatInboxChannelRole } from 'src/engine/metadata-modules/flat-inbox-channel-role/types/flat-inbox-channel-role.type';
import { type FlatRoleTargetMaps } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { findPrincipalBaseAccessRoleUserWorkspaceId } from 'src/engine/permissions/principal-base-access-role/utils/find-principal-base-access-role-user-workspace-id.util';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';
import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';

export const buildInboxChannelShares = ({
  flatRoles,
  flatInboxChannelRoles,
  flatRoleTargetMaps,
  flatWorkspaceMemberMaps,
  roleIdsByTarget,
  rolesAccess,
  workspaceCustomApplicationId,
}: {
  flatRoles: FlatRole[];
  flatInboxChannelRoles: FlatInboxChannelRole[];
  flatRoleTargetMaps: Pick<FlatRoleTargetMaps, 'byUniversalIdentifier'>;
  flatWorkspaceMemberMaps: Pick<FlatWorkspaceMemberMaps, 'idByUserWorkspaceId'>;
  roleIdsByTarget: Pick<RoleIdsByTarget, 'userWorkspaceId'>;
  rolesAccess: Record<string, RoleAccess>;
  workspaceCustomApplicationId: string;
}): InboxChannelShareDTO[] => {
  const hasAiAccess = (roleIds: string[]) =>
    roleIds.some((roleId) =>
      isTwentyPermissionFlagGrantedByRoleAccess({
        roleAccess: rolesAccess[roleId] ?? MISSING_ROLE_ACCESS,
        permissionFlag: PermissionFlagType.AI,
      }),
    );

  return flatRoles.flatMap((flatRole): InboxChannelShareDTO[] => {
    const flatInboxChannelRole = flatInboxChannelRoles.find(
      ({ roleId }) => roleId === flatRole.id,
    );

    if (isPrincipalBaseAccessRole(flatRole)) {
      const userWorkspaceId = findPrincipalBaseAccessRoleUserWorkspaceId({
        roleId: flatRole.id,
        flatRoleTargetMaps,
      });
      const workspaceMemberId = isDefined(userWorkspaceId)
        ? flatWorkspaceMemberMaps.idByUserWorkspaceId[userWorkspaceId]
        : undefined;

      if (
        !isDefined(flatInboxChannelRole) ||
        !isDefined(userWorkspaceId) ||
        !isDefined(workspaceMemberId)
      ) {
        return [];
      }

      return [
        {
          id: flatInboxChannelRole.id,
          principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
          principalId: workspaceMemberId,
          rowCause: RecordShareRowCause.MANUAL,
          hasAiAccess: hasAiAccess(
            roleIdsByTarget.userWorkspaceId[userWorkspaceId] ?? [],
          ),
        },
      ];
    }

    if (!flatRole.canBeAssignedToUsers) {
      return [];
    }

    const roleShare = {
      principalType: RecordSharePrincipalType.ROLE,
      principalId: flatRole.id,
      hasAiAccess: hasAiAccess([flatRole.id]),
    };

    if (flatRole.canAccessAllInboxChannels) {
      return [
        { ...roleShare, id: flatRole.id, rowCause: RecordShareRowCause.RULE },
      ];
    }

    if (!isDefined(flatInboxChannelRole)) {
      return [];
    }

    return [
      {
        ...roleShare,
        id: flatInboxChannelRole.id,
        rowCause:
          flatInboxChannelRole.applicationId === workspaceCustomApplicationId
            ? RecordShareRowCause.MANUAL
            : RecordShareRowCause.APPLICATION,
      },
    ];
  });
};
