import {
  ItemPermissionFlag,
  PermissionFlagType,
} from 'twenty-shared/constants';

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { WEBHOOK_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/webhook/constants/webhook-read-access-policy.constant';

// A webhook sends records with the access of the role it is given
export const WEBHOOK_CREATE_ACCESS_POLICY: AccessPolicy = {
  ...WEBHOOK_READ_ACCESS_POLICY,
  requiredPermissionFlags: [
    ItemPermissionFlag.WEBHOOK_READ,
    ItemPermissionFlag.WEBHOOK_CREATE,
    PermissionFlagType.ROLES,
  ],
};
