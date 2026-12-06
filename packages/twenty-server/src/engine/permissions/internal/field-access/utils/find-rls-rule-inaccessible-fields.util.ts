import { isNonEmptyArray } from 'twenty-shared/utils';

import { type RlsRule } from 'src/engine/permissions/internal/rls/utils/build-rls-record-filter.util';
import { findRlsRulesAccessingOperation } from 'src/engine/permissions/internal/rls/utils/find-rls-rules-accessing-operation.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const OPERATION_TYPE_BY_INACCESSIBLE_FIELDS_KEY = {
  unreadableFields: 'read',
  uneditableFields: 'update',
} as const;

// Rules listing nothing are returned too: one of them matching a record makes a field visible
export const findRlsRuleInaccessibleFields = ({
  computedRecordPermissions,
  objectMetadataId,
  inaccessibleFieldsKey,
}: {
  computedRecordPermissions: RoleRecordsPermissions;
  objectMetadataId: string;
  inaccessibleFieldsKey: 'unreadableFields' | 'uneditableFields';
}): {
  rowLevelPermissionRule: RlsRule;
  fieldMetadataIds: string[];
}[] => {
  const rlsRuleInaccessibleFields = (
    findRlsRulesAccessingOperation({
      computedRecordPermissions,
      objectMetadataId,
      operationType:
        OPERATION_TYPE_BY_INACCESSIBLE_FIELDS_KEY[inaccessibleFieldsKey],
    }) ?? []
  ).map((rowLevelPermissionRule) => ({
    rowLevelPermissionRule,
    fieldMetadataIds: rowLevelPermissionRule[inaccessibleFieldsKey],
  }));

  return rlsRuleInaccessibleFields.some(({ fieldMetadataIds }) =>
    isNonEmptyArray(fieldMetadataIds),
  )
    ? rlsRuleInaccessibleFields
    : [];
};
