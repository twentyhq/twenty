import { ItemPermissionFlag } from 'twenty-shared/constants';

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { AGENT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-agent/constants/agent-read-access-policy.constant';

export const AGENT_CREATE_ACCESS_POLICY: AccessPolicy = {
  ...AGENT_READ_ACCESS_POLICY,
  authPrincipals: {
    ...AGENT_READ_ACCESS_POLICY.authPrincipals,
    application: false,
  },
  requiredPermissionFlags: [
    ItemPermissionFlag.AGENT_READ,
    ItemPermissionFlag.AGENT_CREATE_PRIVATE,
  ],
};
