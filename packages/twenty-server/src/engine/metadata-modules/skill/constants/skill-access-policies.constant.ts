import { PermissionFlagType } from 'twenty-shared/constants';

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

const SKILL_AUTH_PRINCIPALS: AccessPolicy['authPrincipals'] = {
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

// Reads only need the AI flag so the chat composer can list skills
export const SKILL_READ_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: SKILL_AUTH_PRINCIPALS,
  requiredPermissionFlags: [PermissionFlagType.AI],
};

export const SKILL_WRITE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: SKILL_AUTH_PRINCIPALS,
  requiredPermissionFlags: [
    PermissionFlagType.AI,
    PermissionFlagType.AI_SETTINGS,
  ],
};
