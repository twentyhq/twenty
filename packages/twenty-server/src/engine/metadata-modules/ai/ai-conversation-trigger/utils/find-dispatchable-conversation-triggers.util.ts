import { type ConversationTriggerTargetSettings } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type ConversationTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { findDispatchableTriggers } from 'src/engine/core-modules/trigger/utils/find-dispatchable-triggers.util';
import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type FlatTriggerMaps } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-maps.type';

export const findDispatchableConversationTriggers = ({
  flatTriggerMaps,
  flatWorkspaceMemberMaps,
}: {
  flatTriggerMaps: Pick<FlatTriggerMaps, 'byUniversalIdentifier'>;
  flatWorkspaceMemberMaps: Pick<
    FlatWorkspaceMemberMaps,
    'suspendedUserWorkspaceIds'
  >;
}): DispatchableTrigger<ConversationTriggerTarget>[] => {
  const suspendedUserWorkspaceIds = new Set(
    flatWorkspaceMemberMaps.suspendedUserWorkspaceIds,
  );

  return findDispatchableTriggers({
    flatTriggerMaps,
    findTarget: ({
      inboxThreadId,
      createdByUserWorkspaceId,
      targetSettings,
    }) =>
      isDefined(inboxThreadId) &&
      isDefined(createdByUserWorkspaceId) &&
      !suspendedUserWorkspaceIds.has(createdByUserWorkspaceId)
        ? {
            type: 'CONVERSATION' as const,
            inboxThreadId,
            userWorkspaceId: createdByUserWorkspaceId,
            memberApplicationId: (
              targetSettings as ConversationTriggerTargetSettings
            ).applicationId,
          }
        : undefined,
  });
};
