import { type ConversationTriggerTargetSettings } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type ConversationTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { fromFlatTriggerToDispatchableTrigger } from 'src/engine/core-modules/trigger/utils/from-flat-trigger-to-dispatchable-trigger.util';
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

  return Object.values(flatTriggerMaps.byUniversalIdentifier)
    .filter(isDefined)
    .flatMap((flatTrigger) => {
      const { inboxThreadId, createdByUserWorkspaceId } = flatTrigger;

      if (
        !isDefined(inboxThreadId) ||
        !isDefined(createdByUserWorkspaceId) ||
        suspendedUserWorkspaceIds.has(createdByUserWorkspaceId)
      ) {
        return [];
      }

      return (
        fromFlatTriggerToDispatchableTrigger<ConversationTriggerTarget>({
          flatTrigger,
          target: {
            type: 'CONVERSATION',
            inboxThreadId,
            userWorkspaceId: createdByUserWorkspaceId,
            memberApplicationId: (
              flatTrigger.targetSettings as ConversationTriggerTargetSettings
            ).applicationId,
          },
        }) ?? []
      );
    });
};
