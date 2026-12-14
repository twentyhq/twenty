import { type SettingsFormAiConfig } from 'src/engine/metadata-modules/ai/ai-settings-form/types/settings-form-ai-config.type';

export const FIELD_SETTINGS_FORM_AI_CONFIG: SettingsFormAiConfig = {
  registryToolCategories: [],
  registryToolNames: [],
  instructions: `The form defines a field on one object. Its type cannot change here. The form context has the type, the object and the object's existing fields.

The label is what people see in the app. Keep it short, in the workspace language and in the style of the object's other field labels. Its API name is the label in camelCase, and it must differ from the name of every existing field on the object, system fields included.

Pick an icon that matches what the field holds.`,
};
