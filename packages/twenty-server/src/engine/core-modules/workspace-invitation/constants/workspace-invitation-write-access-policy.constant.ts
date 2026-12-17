import { PermissionFlagType } from 'twenty-shared/constants';

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// invitations are sent in a member's name, so only callers acting as a user
export const WORKSPACE_INVITATION_WRITE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: { withUser: true, withoutUser: false },
    application: false,
  },
  requiredPermissionFlags: [PermissionFlagType.WORKSPACE_MEMBERS],
};
