import { type AgentResponseFormat } from 'twenty-shared/ai';

import { type AgentRunInlineConfig } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-inline-config.type';
import { type AgentToolLoadingStrategy } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-tool-loading-strategy.type';

// What a suspended run needs to continue without its caller building it again.
// The caller's roles are left out and derived anew on each continuation; an inline scope is kept with the run
export type AgentRunPersonaSpec =
  | { agentId: string; inlineConfig?: never; assistant?: never }
  | { agentId: null; inlineConfig: AgentRunInlineConfig; assistant?: never }
  // the workspace's built-in assistant, whose turns its conversation's chat builds
  | {
      agentId: null;
      inlineConfig?: never;
      // null when the member left the model to the workspace
      assistant: { modelId: string | null };
    };

export type ConfiguredAgentRunPersonaSpec = Exclude<
  AgentRunPersonaSpec,
  { assistant: object }
>;

export type ConfiguredAgentRunSpec = Exclude<
  AgentRunSpec,
  { assistant: object }
>;

export type AgentRunSpec = AgentRunPersonaSpec & {
  title: string;
  baseSystemPrompt: string;
  // the caller's own instructions, after what the engine says about its pausing tools
  instructions: string | null;
  responseFormat?: AgentResponseFormat;
  capabilities: {
    // ask_question, request_form and propose_tool_call, answered from the conversation
    canAskHumans: boolean;
    // run_agent, which hands work to another agent and waits on its outcome
    canDelegate?: boolean;
    // set when the run that handed the work over is reviewed, which delegating must not bypass
    isDelegatorReviewed?: boolean;
  };
  toolLoadingStrategy?: AgentToolLoadingStrategy;
};
