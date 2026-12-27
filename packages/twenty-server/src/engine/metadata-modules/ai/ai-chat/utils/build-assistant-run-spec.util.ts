import { type AgentRunSpec } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-spec.type';

// The chat builds the assistant's prompt and tools itself, so its spec only says which model it was asked for
export const buildAssistantRunSpec = ({
  title,
  modelId,
}: {
  title: string;
  modelId: string | null;
}): AgentRunSpec => ({
  agentId: null,
  assistant: { modelId },
  title,
  baseSystemPrompt: '',
  instructions: null,
  capabilities: { canAskHumans: true },
});
