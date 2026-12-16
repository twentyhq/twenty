import { ToolCategory } from 'twenty-shared/ai';

import { type SettingsFormAiConfig } from 'src/engine/metadata-modules/ai/ai-settings-form/types/settings-form-ai-config.type';

export const SKILL_SETTINGS_FORM_AI_CONFIG: SettingsFormAiConfig = {
  registryToolCategories: [ToolCategory.METADATA],
  registryToolNames: ['list_objects', 'list_fields'],
  instructions: `The form defines a skill: instructions an AI agent loads when a task calls for them. Agents choose a skill from its description alone, then read its instructions.

The name says what the skill does in a few words, such as Renewal playbook. The description says in one sentence when to use it.

Write the instructions for the agent, in Markdown, in the language of the request: the steps in order, the rules to follow, and what the result looks like. Keep to what the person told you and to what an agent could not guess. When something essential is missing, such as a threshold or who decides, ask instead of inventing it.

When the instructions name objects or fields of the workspace, read them with list_objects and list_fields and use their exact names.

When you change existing instructions, pass them whole, and keep every part the request does not touch word for word, links and references included.`,
};
