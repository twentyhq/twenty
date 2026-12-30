import { type TwentyPermissionFlag } from '@/application/twentyPermissionFlagType';

import { TWENTY_PERMISSION_FLAGS } from './TwentyPermissionFlags';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from './TwentyPermissionFlagUniversalIdentifier';

export const TWENTY_PERMISSION_FLAG_BY_UNIVERSAL_IDENTIFIER = new Map<
  string,
  TwentyPermissionFlag
>(
  Object.values(TWENTY_PERMISSION_FLAGS).map((permissionFlag) => [
    TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[permissionFlag],
    permissionFlag,
  ]),
);
