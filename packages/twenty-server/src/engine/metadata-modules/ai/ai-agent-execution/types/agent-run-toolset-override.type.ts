import { type ToolSet } from 'ai';

export type AgentRunToolsetOverride = {
  authorization: 'caller';
  registryToolNames: readonly string[];
  extraTools: ToolSet;
};
