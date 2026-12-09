import { PermissionFlagType } from 'twenty-shared/constants';

import { SKILL_AUTH_PRINCIPALS } from 'src/engine/metadata-modules/skill/constants/skill-auth-principals.constant';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

export const SKILL_WRITE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: SKILL_AUTH_PRINCIPALS,
  requiredPermissionFlags: [
    PermissionFlagType.AI,
    PermissionFlagType.AI_SETTINGS,
  ],
};
