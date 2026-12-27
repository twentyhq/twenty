import { type AgentRunSpec } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-spec.type';

// The chat builds the assistant's prompt and tools itself, so its spec says only which model it was
// asked for and what it may pause on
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
  capabilities: { canAskHumans: true, canDelegate: true },
});
