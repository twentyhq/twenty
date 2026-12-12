import {
  type AgentTriggerPromptDetails,
  agentTriggerPromptDetailsSchema,
  type ExtendedUIMessage,
} from 'twenty-shared/ai';

export const getAiChatAgentTriggerPromptDetails = (
  message: Pick<ExtendedUIMessage, 'parts'>,
): AgentTriggerPromptDetails | undefined => {
  for (const part of message.parts) {
    if (part.type !== 'text') {
      continue;
    }

    const parsed = agentTriggerPromptDetailsSchema.safeParse(
      part.providerMetadata?.twenty?.agentTrigger,
    );

    if (parsed.success) {
      return parsed.data;
    }
  }

  return undefined;
};
