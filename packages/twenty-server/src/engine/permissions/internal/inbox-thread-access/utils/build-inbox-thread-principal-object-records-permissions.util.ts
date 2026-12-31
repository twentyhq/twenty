import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { buildInboxThreadObjectRecordsPermissions } from 'src/engine/permissions/internal/inbox-thread-access/utils/build-inbox-thread-object-records-permissions.util';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';

const findAccessibleChannelIds = ({
  principal,
  inboxChannelIdsByUserWorkspaceId,
  inboxChannelIdsByApplicationId,
  allInboxChannelIds,
}: {
  principal: BaseAccessRolePrincipal;
  inboxChannelIdsByUserWorkspaceId: Map<string, string[]>;
  inboxChannelIdsByApplicationId: Map<string, string[]>;
  allInboxChannelIds: string[];
}): string[] | undefined => {
  switch (principal.type) {
    case 'userWorkspace':
      return inboxChannelIdsByUserWorkspaceId.get(principal.userWorkspaceId);
    case 'application':
      return inboxChannelIdsByApplicationId.get(principal.applicationId);
    case 'apiKeys':
      return allInboxChannelIds;
    default:
      return assertUnreachable(principal);
  }
};

export const buildInboxThreadPrincipalObjectRecordsPermissions = ({
  principal,
  inboxChannelIdsByUserWorkspaceId,
  inboxChannelIdsByApplicationId,
  allInboxChannelIds,
  isParticipantRuleKept = false,
}: {
  principal: BaseAccessRolePrincipal;
  inboxChannelIdsByUserWorkspaceId: Map<string, string[]>;
  inboxChannelIdsByApplicationId: Map<string, string[]>;
  allInboxChannelIds: string[];
  isParticipantRuleKept?: boolean;
}): ObjectRecordsPermissionsManifest[] => {
  const accessibleChannelIds = findAccessibleChannelIds({
    principal,
    inboxChannelIdsByUserWorkspaceId,
    inboxChannelIdsByApplicationId,
    allInboxChannelIds,
  });

  if (!isDefined(accessibleChannelIds)) {
    return [];
  }

  return buildInboxThreadObjectRecordsPermissions({
    roleUniversalIdentifier: getPrincipalBaseAccessRoleUniversalIdentifier({
      principal,
    }),
    accessibleChannelIds,
    isHeldByWorkspaceMember: principal.type === 'userWorkspace',
    isParticipantRuleKept,
  });
};
