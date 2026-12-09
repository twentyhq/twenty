import { type AgentChatInboxState } from 'twenty-shared/ai';

export const pickChangedAgentChatInboxState = ({
  stateBefore,
  stateAfter,
}: {
  stateBefore: AgentChatInboxState;
  stateAfter: AgentChatInboxState;
}): Partial<AgentChatInboxState> => {
  const valuesBefore: Record<string, unknown> = stateBefore;

  return Object.fromEntries(
    Object.entries(stateAfter).filter(
      ([fieldName, value]) => valuesBefore[fieldName] !== value,
    ),
  );
};
