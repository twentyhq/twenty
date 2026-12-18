import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

export const CONNECTED_ACCOUNT_USER_SESSION_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: false,
    application: false,
  },
  requiredPermissionFlags: [],
};
