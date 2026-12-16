import { PermissionFlagType } from 'twenty-shared/constants';

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

const USER_SESSION_PRINCIPALS = {
  standard: true,
  impersonated: true,
  playground: true,
  workspaceAgnostic: false,
} as const;

// Browsing mirrors the marketplace page, which anyone in the workspace can open
export const MARKETPLACE_TOOLS_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: USER_SESSION_PRINCIPALS,
    apiKey: true,
    oauthClient: true,
    application: true,
  },
  requiredPermissionFlags: [],
};

export const APPLICATION_TOOLS_READ_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: USER_SESSION_PRINCIPALS,
    apiKey: true,
    oauthClient: true,
    application: true,
  },
  requiredPermissionFlags: [PermissionFlagType.APPLICATIONS],
};

// An application could otherwise widen its own reach without a person deciding it
export const APPLICATION_TOOLS_WRITE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: USER_SESSION_PRINCIPALS,
    apiKey: true,
    oauthClient: true,
    application: false,
  },
  requiredPermissionFlags: [PermissionFlagType.APPLICATIONS],
};

// Same principals and flags as the approveApplicationPendingPermissions mutation
export const APPROVE_APPLICATION_PERMISSIONS_ACCESS_POLICY: AccessPolicy = {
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
  requiredPermissionFlags: [
    PermissionFlagType.APPLICATIONS,
    PermissionFlagType.ROLES,
  ],
};
