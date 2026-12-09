import {
  type AgentChatInboxState,
  applyAgentChatInboxAction,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChatInboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-action.enum';
import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { buildInboxThreadReadCursor } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-read-cursor.util';
import { pickChangedAgentChatInboxState } from 'src/engine/metadata-modules/ai/ai-chat/utils/pick-changed-agent-chat-inbox-state.util';
import { toAgentChatInboxState } from 'src/engine/metadata-modules/ai/ai-chat/utils/to-agent-chat-inbox-state.util';

export const buildInboxActionParticipantValues = ({
  action,
  participant,
  writtenAt,
  threadLastActivityAt = null,
  snoozedUntil = null,
}: {
  action: AgentChatInboxAction;
  participant: AgentChatThreadParticipantRow | null;
  writtenAt: Date;
  threadLastActivityAt?: Date | string | null;
  snoozedUntil?: Date | null;
}): Partial<AgentChatInboxState> => {
  const stateBefore = isDefined(participant)
    ? toAgentChatInboxState(participant)
    : null;
  const stateAfter = applyAgentChatInboxAction({
    participant: stateBefore,
    action,
    now: writtenAt,
    threadLastActivityAt: buildInboxThreadReadCursor(threadLastActivityAt),
    snoozedUntil: snoozedUntil?.toISOString() ?? null,
  });

  return isDefined(stateBefore)
    ? pickChangedAgentChatInboxState({ stateBefore, stateAfter })
    : stateAfter;
};
