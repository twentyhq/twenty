/* @license Enterprise */

import { appendCommonExceptionCode } from 'src/utils/custom-exception';

export const RowLevelPermissionRuleExceptionCode = appendCommonExceptionCode({
  ROW_LEVEL_PERMISSION_RULE_NOT_FOUND: 'ROW_LEVEL_PERMISSION_RULE_NOT_FOUND',
  INVALID_ROW_LEVEL_PERMISSION_RULE_DATA:
    'INVALID_ROW_LEVEL_PERMISSION_RULE_DATA',
  ROLE_NOT_FOUND: 'ROLE_NOT_FOUND',
  OBJECT_METADATA_NOT_FOUND: 'OBJECT_METADATA_NOT_FOUND',
} as const);
