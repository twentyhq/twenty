import { ItemPermissionFlag } from 'twenty-shared/constants';

import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { WEBHOOK_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/webhook/constants/webhook-read-access-policy.constant';

export const WEBHOOK_DELETE_ACCESS_POLICY: AccessPolicy = {
  ...WEBHOOK_READ_ACCESS_POLICY,
  requiredPermissionFlags: [
    ItemPermissionFlag.WEBHOOK_READ,
    ItemPermissionFlag.WEBHOOK_DELETE,
  ],
};
