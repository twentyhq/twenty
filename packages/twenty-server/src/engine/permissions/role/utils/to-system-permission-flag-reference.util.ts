import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import {
  type PermissionFlagType,
  SystemPermissionFlag,
  TOOL_PERMISSION_FLAGS,
} from 'twenty-shared/constants';

import { type PermissionFlagReference } from 'src/engine/permissions/role/types/permission-flag-reference.type';

export const toSystemPermissionFlagReference = (
  permissionFlag: PermissionFlagType,
): PermissionFlagReference => ({
  universalIdentifier: SystemPermissionFlag[permissionFlag],
  permissionType: TOOL_PERMISSION_FLAGS.includes(permissionFlag)
    ? 'tool'
    : 'settings',
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
});
