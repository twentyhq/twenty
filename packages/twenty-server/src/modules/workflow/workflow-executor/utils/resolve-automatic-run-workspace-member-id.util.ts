import { isString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export const resolveAutomaticRunWorkspaceMemberId = ({
  triggerType,
  triggerPayload,
  createdByUserWorkspaceId,
  flatWorkspaceMemberMaps,
}: {
  triggerType: WorkflowTriggerType | undefined;
  triggerPayload: unknown;
  createdByUserWorkspaceId: string | null;
  flatWorkspaceMemberMaps: Pick<
    FlatWorkspaceMemberMaps,
    'idByUserWorkspaceId' | 'userWorkspaceIdByUserId'
  > & {
    byId: Partial<
      Record<string, Pick<FlatWorkspaceMember, 'userId' | 'deletedAt'>>
    >;
  };
}): string | null => {
  const triggerWorkspaceMemberId =
    triggerType === WorkflowTriggerType.DATABASE_EVENT &&
    isPlainObject(triggerPayload)
      ? triggerPayload.workspaceMemberId
      : undefined;
  const triggerWorkspaceMember = isString(triggerWorkspaceMemberId)
    ? flatWorkspaceMemberMaps.byId[triggerWorkspaceMemberId]
    : undefined;

  if (
    isString(triggerWorkspaceMemberId) &&
    isDefined(triggerWorkspaceMember) &&
    !isDefined(triggerWorkspaceMember.deletedAt) &&
    isDefined(
      flatWorkspaceMemberMaps.userWorkspaceIdByUserId[
        triggerWorkspaceMember.userId
      ],
    )
  ) {
    return triggerWorkspaceMemberId;
  }

  return isDefined(createdByUserWorkspaceId)
    ? (flatWorkspaceMemberMaps.idByUserWorkspaceId[createdByUserWorkspaceId] ??
        null)
    : null;
};
