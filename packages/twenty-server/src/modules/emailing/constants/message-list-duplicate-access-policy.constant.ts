import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// The copy checks the member's object permissions, so no settings permission is required
export const MESSAGE_LIST_DUPLICATE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: { withUser: true, withoutUser: false },
    application: { withUser: true, withoutUser: false },
  },
  requiredPermissionFlags: [],
};
