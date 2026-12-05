import { type AuthPrincipalGuardConfig } from 'src/engine/guards/types/auth-principal-guard-config.type';

// A session acts as a signed-in member, so only callers that carry one open it
export const FRONT_COMPONENT_MCP_APP_SESSION_AUTH_PRINCIPALS: AuthPrincipalGuardConfig =
  {
    userSession: {
      standard: true,
      impersonated: true,
      playground: false,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: { withUser: true, withoutUser: false },
    application: false,
  };
