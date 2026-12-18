import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

export const APP_KEY_VALUE_WRITE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: false,
    apiKey: false,
    oauthClient: false,
    application: { withUser: false, withoutUser: true },
  },
  requiredPermissionFlags: [],
};
