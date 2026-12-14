import { PermissionFlagType } from 'twenty-shared/constants';

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// A workflow with no member creator runs as the workspace custom application,
// so callers that do not act for a member must not author one
export const WORKFLOW_WRITE_TOOL_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: { withUser: true, withoutUser: false },
    application: true,
  },
  requiredPermissionFlags: [PermissionFlagType.WORKFLOWS],
};
