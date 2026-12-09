import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

const MCP_SERVER_AUTH_PRINCIPALS: AccessPolicy['authPrincipals'] = {
  userSession: {
    standard: true,
    impersonated: true,
    playground: true,
    workspaceAgnostic: false,
  },
  apiKey: true,
  oauthClient: true,
  application: true,
};

// Workflow editors pick tools from this catalog, which exposes no secrets.
export const MCP_SERVER_READ_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: MCP_SERVER_AUTH_PRINCIPALS,
  requiredPermissionFlags: [],
  requiredFeatureFlags: [FeatureFlagKey.IS_MCP_SERVERS_ENABLED],
};

export const MCP_SERVER_WRITE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: MCP_SERVER_AUTH_PRINCIPALS,
  requiredPermissionFlags: [PermissionFlagType.API_KEYS_AND_WEBHOOKS],
  requiredFeatureFlags: [FeatureFlagKey.IS_MCP_SERVERS_ENABLED],
};
