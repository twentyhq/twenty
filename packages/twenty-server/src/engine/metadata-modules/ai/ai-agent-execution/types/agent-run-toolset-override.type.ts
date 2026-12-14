import { type ToolSet } from 'ai';
import { type ToolCategory } from 'twenty-shared/ai';

export type AgentRunToolsetOverride = {
  authorization: 'caller';
  registryToolCategories: readonly ToolCategory[];
  registryToolNames: readonly string[];
  extraTools: ToolSet;
};
