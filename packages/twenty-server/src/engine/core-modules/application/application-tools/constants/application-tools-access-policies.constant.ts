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

// An application never installs, removes or configures another one: that
// would let an app widen its own reach without a person deciding it
export const APPLICATION_TOOLS_WRITE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: USER_SESSION_PRINCIPALS,
    apiKey: true,
    oauthClient: true,
    application: false,
  },
  requiredPermissionFlags: [PermissionFlagType.APPLICATIONS],
};
