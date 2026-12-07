import { isDefined } from 'twenty-shared/utils';

import { type FlatFieldPermission } from 'src/engine/metadata-modules/flat-field-permission/types/flat-field-permission.type';
import { type FieldPermissionInput } from 'src/engine/metadata-modules/object-permission/dtos/upsert-field-permissions.input';
import { type RowLevelPermissionRuleFieldRestrictions } from 'src/engine/metadata-modules/role/tools/utils/split-row-level-permission-rule-field-restrictions.util';

type ExistingRuleFieldPermission = Pick<
  FlatFieldPermission,
  | 'fieldMetadataId'
  | 'rowLevelPermissionRuleId'
  | 'rowLevelPermissionPredicateGroupId'
  | 'canReadFieldValue'
  | 'canUpdateFieldValue'
>;

const toRestriction = ({
  fieldMetadataIds,
  fieldMetadataId,
  currentValue,
}: {
  fieldMetadataIds: string[] | undefined;
  fieldMetadataId: string;
  currentValue: boolean | null | undefined;
}): false | null => {
  if (!isDefined(fieldMetadataIds)) {
    return currentValue === false ? false : null;
  }

  return fieldMetadataIds.includes(fieldMetadataId) ? false : null;
};

// An omitted list keeps the rule's current value; null on both sides clears the field permission
export const buildRowLevelPermissionRuleFieldPermissionInputs = ({
  objectMetadataId,
  fieldRestrictions,
  existingFieldPermissions,
}: {
  objectMetadataId: string;
  fieldRestrictions: RowLevelPermissionRuleFieldRestrictions[];
  existingFieldPermissions: ExistingRuleFieldPermission[];
}): FieldPermissionInput[] =>
  fieldRestrictions.flatMap(
    ({
      rowLevelPermissionRuleId,
      rootPredicateGroupId,
      unreadableFieldMetadataIds,
      uneditableFieldMetadataIds,
    }) => {
      const existingOfRule = existingFieldPermissions.filter(
        (fieldPermission) =>
          fieldPermission.rowLevelPermissionRuleId === rowLevelPermissionRuleId,
      );
      const findCurrent = (fieldMetadataId: string) =>
        existingOfRule.find(
          (fieldPermission) =>
            fieldPermission.fieldMetadataId === fieldMetadataId &&
            fieldPermission.rowLevelPermissionPredicateGroupId ===
              rootPredicateGroupId,
        ) ??
        existingOfRule.find(
          (fieldPermission) =>
            fieldPermission.fieldMetadataId === fieldMetadataId,
        );

      const fieldMetadataIds = [
        ...new Set([
          ...existingOfRule.map(({ fieldMetadataId }) => fieldMetadataId),
          ...(unreadableFieldMetadataIds ?? []),
          ...(uneditableFieldMetadataIds ?? []),
        ]),
      ];

      const rootGroupFieldPermissions = fieldMetadataIds.map(
        (fieldMetadataId) => {
          const current = findCurrent(fieldMetadataId);

          return {
            objectMetadataId,
            fieldMetadataId,
            rowLevelPermissionPredicateGroupId: rootPredicateGroupId,
            canReadFieldValue: toRestriction({
              fieldMetadataIds: unreadableFieldMetadataIds,
              fieldMetadataId,
              currentValue: current?.canReadFieldValue,
            }),
            canUpdateFieldValue: toRestriction({
              fieldMetadataIds: uneditableFieldMetadataIds,
              fieldMetadataId,
              currentValue: current?.canUpdateFieldValue,
            }),
          };
        },
      );

      const otherGroupFieldPermissionsToClear = existingOfRule
        .filter(
          ({ rowLevelPermissionPredicateGroupId }) =>
            isDefined(rowLevelPermissionPredicateGroupId) &&
            rowLevelPermissionPredicateGroupId !== rootPredicateGroupId,
        )
        .map(({ fieldMetadataId, rowLevelPermissionPredicateGroupId }) => ({
          objectMetadataId,
          fieldMetadataId,
          rowLevelPermissionPredicateGroupId,
          canReadFieldValue: null,
          canUpdateFieldValue: null,
        }));

      return [
        ...rootGroupFieldPermissions,
        ...otherGroupFieldPermissionsToClear,
      ];
    },
  );
