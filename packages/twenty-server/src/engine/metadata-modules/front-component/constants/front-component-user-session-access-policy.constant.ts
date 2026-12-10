import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

export const FRONT_COMPONENT_USER_SESSION_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: false,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: false,
    application: false,
  },
  requiredPermissionFlags: [],
};
