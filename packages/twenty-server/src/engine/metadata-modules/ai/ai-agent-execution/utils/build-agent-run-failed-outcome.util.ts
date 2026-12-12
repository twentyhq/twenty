import { type AgentRunCallerOutcome } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller-outcome.type';

export const buildAgentRunFailedOutcome = (
  error: unknown,
): AgentRunCallerOutcome => ({
  status: 'FAILED',
  error: error instanceof Error ? error.message : String(error),
});
