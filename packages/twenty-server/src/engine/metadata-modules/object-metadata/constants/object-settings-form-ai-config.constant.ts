import { type SettingsFormAiConfig } from 'src/engine/metadata-modules/ai/ai-settings-form/types/settings-form-ai-config.type';

export const OBJECT_SETTINGS_FORM_AI_CONFIG: SettingsFormAiConfig = {
  registryToolCategories: [],
  registryToolNames: [],
  instructions: `The form defines an object: a kind of record the workspace keeps, such as Companies or Invoices. The form context has every other existing object, hidden and system ones included.

The labels are what people see in the app. Keep them short, in the workspace language and in the style of the existing labels: the singular names one record, the plural names the list. Change both together. Unless doLabelsRenameApi is false in the form context, their API names are the labels in camelCase, and neither can be the name of an existing object: when the name is taken, say so and ask for another one, even if the person insists. When an existing object already covers the request, say so and ask before you fill the form.

When doLabelsRenameApi is true in the form context, new labels can also rename the object in the API, and integrations that use its current names would then stop working. Say so and ask the person to confirm before you change the labels.

When you set the icon, pick one that matches what a record stands for. When you set the color, pick one the closest objects do not use: gray is only the default of a new object. When you set the description, say in one sentence what one record stands for.

The fields and relations of the object are not in this form: people add them on the object's Fields tab, once it exists. When the request lists some, say where to add them.`,
};
