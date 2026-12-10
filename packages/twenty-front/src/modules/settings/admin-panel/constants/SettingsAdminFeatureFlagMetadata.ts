import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import { FeatureFlagKey } from '~/generated-admin/graphql';

// Public flags use server-provided client config metadata to stay consistent with the lab.
export const SETTINGS_ADMIN_FEATURE_FLAG_METADATA: Record<
  FeatureFlagKey,
  { label: MessageDescriptor; description: MessageDescriptor }
> = {
  [FeatureFlagKey.IS_CONFIGURABLE_SEARCH_FIELDS_ENABLED]: {
    label: msg`Configurable search fields`,
    description: msg`Choose which fields are used when searching for records.`,
  },
  [FeatureFlagKey.IS_REST_METADATA_API_NEW_FORMAT_DIRECT]: {
    label: msg`Direct REST metadata responses`,
    description: msg`Return metadata directly instead of wrapping it in the legacy response envelope.`,
  },
  [FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED]: {
    label: msg`Record sharing`,
    description: msg`Let people restrict and share individual records.`,
  },
  [FeatureFlagKey.IS_INTERNAL_IMPORT_COLUMN_ENABLED]: {
    label: msg`Internal import setting column`,
    description: msg`Read the internal import setting from its new workspace column. Turned on by the 2.59 upgrade.`,
  },
  [FeatureFlagKey.IS_AI_CHAT_COMPONENT_BUILDER_ENABLED]: {
    label: msg`AI chat component builder`,
    description: msg`Create and preview frontend components in AI chat before adding them to the Workspace app.`,
  },
  [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED]: {
    label: msg`AI chat inbox`,
    description: msg`Turn the AI tab into an inbox to triage, assign, snooze and follow chats, let workflows send messages and agent questions to a member's inbox, and show a Conversations tab on record pages.`,
  },
  [FeatureFlagKey.IS_AGENT_CHAT_DIRECT_MESSAGE_IDENTITY_ENABLED]: {
    label: msg`Direct message pair identity`,
    description: msg`Reuse the same conversation when the same two workspace members start a direct message. Enabled after the workspace upgrade completes.`,
  },
  [FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED]: {
    label: msg`Chat access rules`,
    description: msg`Write the rules that let members reach the chats they own, take part in or whose channel their roles open. Chats stay reachable through their shares until the workspace is migrated.`,
  },
  [FeatureFlagKey.IS_MCP_SERVERS_ENABLED]: {
    label: msg`MCP servers`,
    description: msg`Register external MCP servers in Developers settings and expose their tools to AI chat.`,
  },
  // TODO(@charlesBochet): remove after 2026-12-27. Temporary channel write access for admins and API keys, only to unblock customers who reported broken links, merges and deletes
  [FeatureFlagKey.IS_ADMIN_CHANNEL_WRITE_ACCESS_RESTORED]: {
    label: msg`Admin channel write access`,
    description: msg`Turn on for a workspace that reported broken links, merges or deletes. Gives the Admin role back its write access to messages and calendar events, without letting it see more of them.`,
  },
  // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
  [FeatureFlagKey.IS_CHANNEL_VISIBILITY_ENFORCED_ON_API_KEYS]: {
    label: msg`Channel visibility on API keys`,
    description: msg`Remove the message and calendar access of API keys on roles assignable to users. While off, those API keys read them as a member who doesn't own the channel would, and keep their role's write access to them.`,
  },
  [FeatureFlagKey.IS_PRIVATE_RECORDS_ENABLED]: {
    label: msg`Private records`,
    description: msg`Apply private records on objects that aren't private by default. Always on for workspaces that have set record sharing. Turning this off makes records set as private on those objects visible again.`,
  },
  [FeatureFlagKey.IS_AI_DATA_POLICY_ENABLED]: {
    label: msg`AI data policy and Privacy tab`,
    description: msg`Show the Privacy tab and enforce its AI data policy and data sharing settings. Turning this off lifts any stored policy. Enable after the instance upgrade completes.`,
  },
  [FeatureFlagKey.IS_RECORD_GROUP_TABS_ENABLED]: {
    label: msg`Group tabs`,
    description: msg`Let grouped table and list views show their groups as tabs, one group at a time. Enable after the instance upgrade completes.`,
  },
  [FeatureFlagKey.IS_FORMULA_FIELD_ENABLED]: {
    label: msg`Formula fields`,
    description: msg`Let fields compute their value from an expression over the record and its related records.`,
  },
  [FeatureFlagKey.IS_FRONT_COMPONENT_IFRAME_RENDERER_ENABLED]: {
    label: msg`Front components in iframes`,
    description: msg`Render app front components in a sandboxed iframe instead of a worker. Camera and microphone capture is not available there yet.`,
  },
  [FeatureFlagKey.IS_LOOKUP_COLUMNS_ENABLED]: {
    label: msg`Lookup columns`,
    description: msg`Add table columns that show a field of a related record, such as a person's company industry. Enable after the instance upgrade completes.`,
  },
  [FeatureFlagKey.IS_WIDGET_CONDITIONAL_AVAILABILITY_ENABLED]: {
    label: msg`Widget visibility rule tree`,
    description: msg`Read the visibility rule of page layout widgets from its tree form only. Enabled after the workspace upgrade copies the stored rules.`,
  },
  [FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED]: {
    label: msg`Command menu rule trees`,
    description: msg`Read the availability and pinning rules of command menu items from their tree form only. Enabled after the workspace upgrade copies the stored rules.`,
  },
  [FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED]: {
    label: msg`Dashboard filters`,
    description: msg`Let dashboards have filters that viewers can change. Each filter applies to the widgets that use it.`,
  },
  [FeatureFlagKey.IS_LOGIC_FUNCTION_EGRESS_PROXY_ENABLED]: {
    label: msg`Logic function egress proxy`,
    description: msg`Send the logic functions of apps that declare outbound hosts through the egress proxy, which only connects each run to those hosts.`,
  },
  [FeatureFlagKey.IS_SETTINGS_SEARCH_ENABLED]: {
    label: msg`Settings search`,
    description: msg`Find settings pages, tabs and sections from the command menu once you start typing.`,
  },
  [FeatureFlagKey.IS_APPLICATION_GRANT_APPROVAL_ENABLED]: {
    label: msg`App permission approval`,
    description: msg`Hold back wider access asked by a marketplace app upgrade until a member who can manage apps and roles approves it.`,
  },
  [FeatureFlagKey.IS_MCP_APPS_ENABLED]: {
    label: msg`MCP Apps`,
    description: msg`Show front components inside AI clients that support MCP Apps, such as Claude and ChatGPT, when a tool displays one.`,
  },
  [FeatureFlagKey.IS_SETTINGS_FORM_AI_ENABLED]: {
    label: msg`AI on settings forms`,
    description: msg`Show a floating AI input on settings forms that fills the fields for you to review and save.`,
  },
  [FeatureFlagKey.IS_METADATA_SHARING_ENABLED]: {
    label: msg`Metadata sharing`,
    description: msg`Let creators share their private workflows with other members.`,
  },
};
