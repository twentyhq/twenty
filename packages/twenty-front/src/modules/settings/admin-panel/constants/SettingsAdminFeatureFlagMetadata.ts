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
  [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED]: {
    label: msg`AI chat inbox`,
    description: msg`Turn the AI tab into an inbox to triage, assign, snooze and follow chats, let workflows send messages and agent questions to a member's inbox, and show a Conversations tab on record pages.`,
  },
  [FeatureFlagKey.IS_MCP_SERVERS_ENABLED]: {
    label: msg`MCP servers`,
    description: msg`Register external MCP servers in Developers settings and expose their tools to AI chat.`,
  },
  // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
  [FeatureFlagKey.IS_CHANNEL_VISIBILITY_ENFORCED_ON_API_KEYS]: {
    label: msg`Channel visibility on API keys`,
    description: msg`Remove the message and calendar access of API keys on roles assignable to users. While off, those API keys read them as a member who doesn't own the channel would, and keep their role's write access to them.`,
  },
  [FeatureFlagKey.IS_PRIVATE_RECORDS_ENABLED]: {
    label: msg`Private records`,
    description: msg`Apply private records. Turning this off makes records set as private visible again.`,
  },
  [FeatureFlagKey.IS_AI_DATA_POLICY_ENABLED]: {
    label: msg`AI data policy and Privacy tab`,
    description: msg`Show the Privacy tab and enforce its AI data policy and data sharing settings. Turning this off lifts any stored policy. Enable after the instance upgrade completes.`,
  },
  [FeatureFlagKey.IS_RECORD_GROUP_TABS_ENABLED]: {
    label: msg`Group tabs`,
    description: msg`Let grouped table and list views show their groups as tabs, one group at a time. Enable after the instance upgrade completes.`,
  },
  [FeatureFlagKey.IS_FRONT_COMPONENT_IFRAME_RENDERER_ENABLED]: {
    label: msg`Front components in iframes`,
    description: msg`Render app front components in a sandboxed iframe instead of a worker. Camera and microphone capture is not available there yet.`,
  },
  [FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED]: {
    label: msg`Command menu rule trees`,
    description: msg`Read the availability and pinning rules of command menu items from their tree form only. Enabled after the workspace upgrade copies the stored rules.`,
  },
  [FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED]: {
    label: msg`Dashboard filters`,
    description: msg`Let dashboards have filters that viewers can change. Each filter applies to the widgets that use it.`,
  },
  [FeatureFlagKey.IS_EGRESS_PROXY_FOR_ALL_LOGIC_FUNCTIONS_ENABLED]: {
    label: msg`Egress proxy for all logic functions`,
    description: msg`Send the logic functions of apps that declare no outbound hosts, and workflow code steps, through the egress proxy too. Their runs can then reach public hosts only.`,
  },
  [FeatureFlagKey.IS_MCP_APPS_ENABLED]: {
    label: msg`MCP Apps`,
    description: msg`Show front components inside AI clients that support MCP Apps, such as Claude and ChatGPT, when a tool displays one.`,
  },
  [FeatureFlagKey.IS_METADATA_SHARING_ENABLED]: {
    label: msg`Metadata sharing`,
    description: msg`Let creators share their private workflows with other members.`,
  },
  [FeatureFlagKey.IS_ALL_VIEWS_ENABLED]: {
    label: msg`All views`,
    description: msg`Show views as pills with an All views menu, and edit a view as a draft until it is saved.`,
  },
  [FeatureFlagKey.IS_INSTALLED_APPLICATIONS_AS_CODE_ENABLED]: {
    label: msg`Installed apps as code`,
    description: msg`Alpha. Export the installed apps with the workspace custom app, and check them when it is applied from code.`,
  },
  [FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED]: {
    label: msg`App access editing`,
    description: msg`Let admins give an installed marketplace app record access beyond what it asks for, from the app's Access tab.`,
  },
  [FeatureFlagKey.IS_FUNCTIONS_PAGE_ENABLED]: {
    label: msg`Functions page`,
    description: msg`Show Functions in the sidebar and the command menu, with a list and a page for each function.`,
  },
};
