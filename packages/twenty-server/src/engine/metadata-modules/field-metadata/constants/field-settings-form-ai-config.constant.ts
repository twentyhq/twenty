import { ToolCategory } from 'twenty-shared/ai';

import { type SettingsFormAiConfig } from 'src/engine/metadata-modules/ai/ai-settings-form/types/settings-form-ai-config.type';

export const FIELD_SETTINGS_FORM_AI_CONFIG: SettingsFormAiConfig = {
  registryToolCategories: [ToolCategory.METADATA],
  registryToolNames: ['get_object_metadata'],
  instructions: `The form creates a field on one object. Its type was picked on the previous step and cannot change here. The form context has the type, the object and the object's existing fields.

The label is what people see in the app. Keep it short, in the workspace language and in the style of the object's other field labels. It must differ from every existing field on the object.

Pick an icon that matches what the field holds.`,
};
