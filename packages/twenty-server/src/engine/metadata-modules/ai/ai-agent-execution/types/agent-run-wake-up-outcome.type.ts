import { type PendingWakeUpOutcome } from 'src/engine/core-modules/pending-wake-up/types/pending-wake-up-outcome.type';
import { type AgentRunCallerOutcome } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller-outcome.type';

export type AgentRunWakeUpOutcome =
  | PendingWakeUpOutcome
  | { type: 'MESSAGE_RECEIVED' }
  // the run this one handed work to ended
  | { type: 'RUN_SETTLED'; run: AgentRunCallerOutcome };
