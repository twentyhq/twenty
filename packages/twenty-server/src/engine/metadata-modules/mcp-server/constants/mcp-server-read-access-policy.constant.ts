import { FeatureFlagKey } from 'twenty-shared/types';

import { MCP_SERVER_AUTH_PRINCIPALS } from 'src/engine/metadata-modules/mcp-server/constants/mcp-server-auth-principals.constant';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// Workflow editors pick tools from this catalog, which exposes no secrets.
export const MCP_SERVER_READ_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: MCP_SERVER_AUTH_PRINCIPALS,
  requiredPermissionFlags: [],
  requiredFeatureFlags: [FeatureFlagKey.IS_MCP_SERVERS_ENABLED],
};
