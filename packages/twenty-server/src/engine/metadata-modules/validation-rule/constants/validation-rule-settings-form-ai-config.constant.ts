import { ToolCategory } from 'twenty-shared/ai';

import { type SettingsFormAiConfig } from 'src/engine/metadata-modules/ai/ai-settings-form/types/settings-form-ai-config.type';

export const VALIDATION_RULE_SETTINGS_FORM_AI_CONFIG: SettingsFormAiConfig = {
  registryToolCategories: [ToolCategory.METADATA],
  registryToolNames: [
    'list_objects',
    'list_fields',
    'validate_validation_rule_expression',
  ],
  instructions: `The form edits a validation rule of one object: a condition its records must meet to be saved, and the message shown when they do not.

The object's own fields are in the form context. Read a related object's fields with list_objects before using them in a condition.

The expression parameter of validate_validation_rule_expression describes the condition syntax. Check a condition with that tool before you put it in the form.`,
};
