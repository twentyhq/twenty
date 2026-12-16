import { FRONT_COMPONENT_USER_SESSION_ACCESS_POLICY } from 'src/engine/metadata-modules/front-component/constants/front-component-user-session-access-policy.constant';
import { type AuthPrincipalGuardConfig } from 'src/engine/guards/types/auth-principal-guard-config.type';

// MCP hosts call through OAuth clients, which act as their signed-in member
export const FRONT_COMPONENT_MCP_APP_SESSION_AUTH_PRINCIPALS: AuthPrincipalGuardConfig =
  {
    ...FRONT_COMPONENT_USER_SESSION_ACCESS_POLICY.authPrincipals,
    oauthClient: { withUser: true, withoutUser: false },
  };
