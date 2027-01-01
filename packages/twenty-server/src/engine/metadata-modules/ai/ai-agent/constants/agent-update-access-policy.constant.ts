import { ItemPermissionFlag } from 'twenty-shared/constants';

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { AGENT_AUTH_PRINCIPALS } from 'src/engine/metadata-modules/ai/ai-agent/constants/agent-auth-principals.constant';

export const AGENT_UPDATE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: AGENT_AUTH_PRINCIPALS,
  requiredPermissionFlags: [
    ItemPermissionFlag.AGENT_READ,
    ItemPermissionFlag.AGENT_UPDATE,
  ],
  acceptsPermissionOnOneItem: true,
};
