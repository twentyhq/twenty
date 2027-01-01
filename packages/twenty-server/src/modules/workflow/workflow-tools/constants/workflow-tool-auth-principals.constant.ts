import { type AuthPrincipalGuardConfig } from 'src/engine/guards/types/auth-principal-guard-config.type';

export const WORKFLOW_TOOL_AUTH_PRINCIPALS: AuthPrincipalGuardConfig = {
  userSession: {
    standard: true,
    impersonated: true,
    playground: true,
    workspaceAgnostic: false,
  },
  apiKey: true,
  oauthClient: true,
  application: true,
};
