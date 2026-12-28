import {
  type AgentTriggerPromptDetails,
  type ExtendedUIMessagePart,
} from 'twenty-shared/ai';

export const buildConversationTriggerMessageParts = ({
  instructions,
  occurredAt,
}: {
  instructions: string;
  occurredAt: string;
}): ExtendedUIMessagePart[] => {
  const promptDetails: AgentTriggerPromptDetails = {
    type: 'CRON',
    agentId: null,
    instructions,
  };

  return [
    {
      type: 'text',
      text: [
        `A subscription of this conversation fired at ${occurredAt}. The member did not just write this: follow the instructions you left for yourself when you subscribed.`,
        instructions,
      ].join('\n\n'),
      providerMetadata: { twenty: { agentTrigger: promptDetails } },
    },
  ];
};
