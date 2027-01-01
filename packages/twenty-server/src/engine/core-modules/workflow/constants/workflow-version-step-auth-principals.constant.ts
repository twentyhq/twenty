import { type AuthPrincipalGuardConfig } from 'src/engine/guards/types/auth-principal-guard-config.type';

export const WORKFLOW_VERSION_STEP_AUTH_PRINCIPALS: AuthPrincipalGuardConfig = {
  userSession: {
    standard: true,
    impersonated: true,
    playground: true,
    workspaceAgnostic: false,
  },
  apiKey: false,
  oauthClient: { withUser: true, withoutUser: false },
  application: { withUser: true, withoutUser: false },
};
