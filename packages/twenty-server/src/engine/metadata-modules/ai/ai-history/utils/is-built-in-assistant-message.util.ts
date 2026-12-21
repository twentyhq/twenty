import { type ActorMetadata } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { type InboxMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message.workspace-entity';
import { type AgentTurnWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-turn.workspace-entity';

export const isBuiltInAssistantMessage = ({
  message,
  turn,
}: {
  message: Pick<
    InboxMessageWorkspaceEntity,
    | 'role'
    | 'threadId'
    | 'turnId'
    | 'agentId'
    | 'senderWorkspaceMemberId'
    | 'senderApplicationId'
  >;
  turn?:
    | (Pick<AgentTurnWorkspaceEntity, 'id' | 'threadId' | 'agentId'> & {
        createdBy: {
          context:
            | (ActorMetadata['context'] & {
                isBuiltInAssistant?: boolean;
              })
            | null;
        };
      })
    | null;
}): boolean => {
  if (
    message.role !== InboxMessageRole.ASSISTANT ||
    isDefined(message.agentId) ||
    isDefined(message.senderWorkspaceMemberId) ||
    isDefined(message.senderApplicationId) ||
    !isDefined(turn) ||
    message.turnId !== turn.id ||
    message.threadId !== turn.threadId ||
    isDefined(turn.agentId)
  ) {
    return false;
  }

  return turn.createdBy.context?.isBuiltInAssistant ?? false;
};
