import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// These tools read the dashboards through the record permissions of the caller
export const DASHBOARD_READ_TOOL_ACCESS_POLICY: AccessPolicy = {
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
  requiredPermissionFlags: [],
};
