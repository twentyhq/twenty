import { type ToolCategory } from 'twenty-shared/ai';

export type SettingsFormAiConfig = {
  registryToolCategories: readonly ToolCategory[];
  registryToolNames: readonly string[];
  instructions: string;
};
