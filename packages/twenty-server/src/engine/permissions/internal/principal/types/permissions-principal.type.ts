/* @license Enterprise */

export type PermissionsRolePrincipal = {
  type: 'role';
};

export type PermissionsWorkspaceMemberPrincipal = {
  type: 'workspaceMember';
  userWorkspaceId: string;
  workspaceMemberId: string;
};

export type PermissionsApiKeyPrincipal = {
  type: 'apiKey';
  apiKeyId: string;
};

export type PermissionsAgentPrincipal = {
  type: 'agent';
  agentId: string;
};

export type PermissionsWebhookPrincipal = {
  type: 'webhook';
  webhookId: string;
};

export type PermissionsWorkflowPrincipal = {
  type: 'workflow';
  workflowId: string;
};

export type PermissionsApplicationIdPrincipal = {
  type: 'application';
  applicationId: string;
};

export type PermissionsCustomApplicationPrincipal = {
  type: 'customApplication';
};

export type PermissionsMainPrincipal =
  | PermissionsWorkspaceMemberPrincipal
  | PermissionsApiKeyPrincipal
  | PermissionsAgentPrincipal
  | PermissionsWebhookPrincipal
  | PermissionsWorkflowPrincipal
  | PermissionsApplicationIdPrincipal
  | PermissionsRolePrincipal;

export type PermissionsLimitingPrincipal = PermissionsAgentPrincipal;

export type PermissionsApplicationPrincipal =
  | PermissionsApplicationIdPrincipal
  | PermissionsCustomApplicationPrincipal;
