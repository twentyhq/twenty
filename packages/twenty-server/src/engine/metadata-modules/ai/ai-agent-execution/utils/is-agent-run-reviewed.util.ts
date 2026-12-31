import { type AgentRunSpec } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-spec.type';
import { type ResolvedAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';

// a reviewed run may still be unable to ask, as one started from the API is
export const isAgentRunReviewed = ({
  persona,
  capabilities: { canAskHumans, isDelegatorReviewed = false },
}: {
  persona: ResolvedAgentRunPersona;
  capabilities: AgentRunSpec['capabilities'];
}): boolean =>
  canAskHumans ||
  isDelegatorReviewed ||
  (persona.type === 'agent' && persona.hasReviewer);
