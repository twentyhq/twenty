import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { MCP_SERVER_AUTH_PRINCIPALS } from 'src/engine/metadata-modules/mcp-server/constants/mcp-server-auth-principals.constant';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

export const MCP_SERVER_WRITE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: MCP_SERVER_AUTH_PRINCIPALS,
  requiredPermissionFlags: [PermissionFlagType.API_KEYS_AND_WEBHOOKS],
  requiredFeatureFlags: [FeatureFlagKey.IS_MCP_SERVERS_ENABLED],
};
