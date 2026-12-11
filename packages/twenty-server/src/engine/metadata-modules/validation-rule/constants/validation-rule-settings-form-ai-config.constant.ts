import { ToolCategory } from 'twenty-shared/ai';
import { VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION } from 'twenty-shared/constants';

import { type SettingsFormAiConfig } from 'src/engine/metadata-modules/ai/ai-settings-form/types/settings-form-ai-config.type';

export const VALIDATION_RULE_SETTINGS_FORM_AI_CONFIG: SettingsFormAiConfig = {
  registryToolCategories: [ToolCategory.METADATA],
  registryToolNames: [
    'get_object_metadata',
    'get_field_metadata',
    'validate_validation_rule_expression',
  ],
  instructions: `The form edits a validation rule of one object: a condition its records must meet to be saved, and the message shown when they do not.

The object's own fields are in the form context. Read a related object's fields with get_object_metadata before using them in a condition.

Condition syntax:
${VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION}

Check a condition with validate_validation_rule_expression before you put it in the form.

A new rule starts with a default name, "New rule" translated into the workspace language. Treat that name as a placeholder and replace it with a short name for the condition.`,
};
