import { isDefined } from 'twenty-shared/utils';

import { type AgentRunWakeUpOutcome } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-wake-up-outcome.type';
import { type AgentRunWaker } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-waker.type';

export const findAgentRunWaker = ({
  outcome,
  queuedMessageIds: [wakingMessageId],
}: {
  outcome: AgentRunWakeUpOutcome;
  queuedMessageIds: string[];
}): AgentRunWaker | undefined => {
  if (outcome.type === 'MESSAGE_RECEIVED' && isDefined(wakingMessageId)) {
    return { messageId: wakingMessageId };
  }

  if (outcome.type === 'ANSWERED' && 'answeredBy' in outcome.answer) {
    return outcome.answer.answeredBy;
  }

  return undefined;
};
