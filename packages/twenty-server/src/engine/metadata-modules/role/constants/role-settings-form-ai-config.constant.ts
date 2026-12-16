import { type SettingsFormAiConfig } from 'src/engine/metadata-modules/ai/ai-settings-form/types/settings-form-ai-config.type';

export const ROLE_SETTINGS_FORM_AI_CONFIG: SettingsFormAiConfig = {
  registryToolCategories: [],
  registryToolNames: [],
  instructions: `The form defines a role: what the members, AI agents and API keys that have it can do in the workspace. The form context says whether the role is new and how many of each have it.

A new role starts with every permission. Set it to what the request describes: grant only what the role needs, and turn off the rest. On an existing role, change only the permissions the request names, since the people who have it are affected as soon as it is saved.

Record permissions apply to every object. Edit, Delete and Destroy need See; Delete can be undone, Destroy cannot. Permissions on one object, field or set of records are not in this form: people set them under Objects on the Permissions tab. When the request needs them, fill in the rest and say what to set there.

Layout and Logic each have an all access switch, which grants every permission of its list, the ones added later included. To grant only some, turn the switch off and list them.

Do not stop the role from being assignable to a kind that already has it.

Say in your answer which sensitive permissions you granted, such as Destroy, an all access switch, or managing roles, users, billing or security.`,
};
