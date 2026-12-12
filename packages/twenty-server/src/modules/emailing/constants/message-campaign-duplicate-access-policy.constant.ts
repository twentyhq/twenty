import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// Object permissions decide, so no settings permission is required
export const MESSAGE_CAMPAIGN_DUPLICATE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: true,
    oauthClient: true,
    application: true,
  },
  requiredPermissionFlags: [],
};
