import { type InboxTurnOutcome } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-turn-outcome.type';
import { type AgentRunSummary } from 'twenty-shared/ai';

import { type AgentRunContinuationCompletion } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-continuation-completion.type';
import { type AgentRunnerOutcome } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-runner-outcome.type';

export type AgentRunnerResult = {
  outcome: AgentRunnerOutcome;
  // the run so far, across every segment of a continued run
  summary: AgentRunSummary;
  continuationCompletion?: AgentRunContinuationCompletion;
  // how the turn ended for its conversation, which the chat counts
  turnOutcome?: InboxTurnOutcome;
};
