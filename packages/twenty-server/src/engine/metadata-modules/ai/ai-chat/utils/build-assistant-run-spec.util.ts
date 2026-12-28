import { type AgentRunSpec } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-spec.type';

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
