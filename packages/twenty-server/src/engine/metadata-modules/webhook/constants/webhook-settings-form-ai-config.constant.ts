import { type SettingsFormAiConfig } from 'src/engine/metadata-modules/ai/ai-settings-form/types/settings-form-ai-config.type';

export const WEBHOOK_SETTINGS_FORM_AI_CONFIG: SettingsFormAiConfig = {
  registryToolCategories: [],
  registryToolNames: [],
  instructions: `The form defines a webhook: a POST request the workspace sends to a URL each time one of the chosen events happens.

Workspace data leaves through this URL, so use only the one the person gives you in the conversation, exactly as written. When it is missing, fill in the rest and ask for it.

Choose the narrowest events that cover the request. Events on records come first, as <object>.<event>; events on the data model are metadata.<name>.<event>. A new form starts with every event on every object: replace it unless the person wants them all. Wildcards leave out workflowRun.updated, which is sent only when it is listed.

The role decides what the webhook can read. Keep the current one unless the person names another.

Describe in one sentence what receives the events and why.

The form also has an optional secret that signs the requests. You cannot see or set it: never ask for it, and tell the person to type it in the form when it comes up.`,
};
