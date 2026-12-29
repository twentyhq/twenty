import { type PermissionFlagType } from 'twenty-shared/constants';

// Withheld: what lets a client get around its limit, by creating something that acts outside it (a
// credential, an identity, app code, an automation) or by deleting records with what holds them.
// Every flag is listed so that a new one has to be decided.
export const IS_PERMISSION_FLAG_KEPT_BY_LIMITED_OAUTH_CLIENT: Record<
  PermissionFlagType,
  boolean
> = {
  API_KEYS_AND_WEBHOOKS: false,
  WORKSPACE_MEMBERS: false,
  SECURITY: false,
  WORKFLOWS: false,
  AI_SETTINGS: false,
  APPLICATIONS: false,
  MARKETPLACE_APPS: false,
  DATA_MODEL: false,
  WORKSPACE: false,

  ROLES: true,
  IMPERSONATE: true,
  SSO_BYPASS: true,
  LAYOUTS: true,
  BILLING: true,
  READ_PRIVATE_CHANNELS: true,
  AI: true,
  VIEWS: true,
  UPLOAD_FILE: true,
  DOWNLOAD_FILE: true,
  SEND_EMAIL_TOOL: true,
  CREATE_CALENDAR_EVENT_TOOL: true,
  HTTP_REQUEST_TOOL: true,
  CODE_INTERPRETER_TOOL: true,
  IMPORT_CSV: true,
  EXPORT_CSV: true,
  CONNECTED_ACCOUNTS: true,
  PROFILE_INFORMATION: true,
};
