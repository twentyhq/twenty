/* @license Enterprise */

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// Front components carry a user-bound application token
export const APP_BILLING_SUBSCRIPTION_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: false,
    apiKey: false,
    oauthClient: false,
    application: true,
  },
  requiredPermissionFlags: [],
};
