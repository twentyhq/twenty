import { type TwentyPermissionFlag } from '@/application/twentyPermissionFlagType';

import { ItemPermissionFlag } from './ItemPermissionFlag';
import { PermissionFlagType } from './PermissionFlagType';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from './TwentyPermissionFlagUniversalIdentifier';

export const TWENTY_PERMISSION_FLAG_BY_UNIVERSAL_IDENTIFIER = new Map<
  string,
  TwentyPermissionFlag
>(
  [
    ...Object.values(PermissionFlagType),
    ...Object.values(ItemPermissionFlag),
  ].map((permissionFlag) => [
    TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[permissionFlag],
    permissionFlag,
  ]),
);
