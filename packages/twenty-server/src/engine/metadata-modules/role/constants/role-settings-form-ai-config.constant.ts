import { type SettingsFormAiConfig } from 'src/engine/metadata-modules/ai/ai-settings-form/types/settings-form-ai-config.type';

export const ROLE_SETTINGS_FORM_AI_CONFIG: SettingsFormAiConfig = {
  registryToolCategories: [],
  registryToolNames: [],
  instructions: `The form defines a role: what the members, AI agents and API keys that have it can do in the workspace. The form context says whether the role is new and how many of each have it.

A new role starts with every permission. Set it to what the request describes: grant only what the role needs, and turn off the rest. On an existing role, change only the permissions the request names, since the people who have it are affected as soon as it is saved.

Record permissions apply to every object, except the ones that have their own access, listed in the form context with what the role can do on all their records and on some of them. On a new role, the Attachments and Call recordings listed there follow the record permissions you set. Edit, Delete and Destroy need See; Delete can be undone, Destroy cannot. Permissions on one object, field or set of records are not in this form: people set them under Objects on the Permissions tab. When the request needs them, or goes against the access an object already has, fill in the rest and say what to set there.

Inbox channels are not in this form either: people set them under Channels on the Permissions tab. When the form context says the role opens every inbox channel, say in your answer that it does, the ones created later included.

Layout and Logic each have an all access switch, which grants every permission of its list, the ones added later included. To grant only some, turn the switch off and list them. A role for agents and not for workspace members has no such switch: list each permission it needs.

Do not stop the role from being assignable to a kind that already has it.

Say in your answer which sensitive permissions you granted, such as Destroy, an all access switch, or managing roles, users, billing or security.`,
};
