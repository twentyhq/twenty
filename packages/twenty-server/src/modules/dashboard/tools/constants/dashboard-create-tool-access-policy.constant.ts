import { ItemPermissionFlag } from 'twenty-shared/constants';

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

export const DASHBOARD_CREATE_TOOL_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: true,
    oauthClient: true,
    application: { withUser: true, withoutUser: true, withAgent: true },
  },
  requiredPermissionFlags: [ItemPermissionFlag.PAGE_CREATE],
};
