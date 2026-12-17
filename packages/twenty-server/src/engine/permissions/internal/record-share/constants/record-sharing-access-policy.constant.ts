/* @license Enterprise */

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// Sharing is checked against the signed-in user, so only principals acting for a user qualify
export const RECORD_SHARING_ACCESS_POLICY: AccessPolicy = {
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
