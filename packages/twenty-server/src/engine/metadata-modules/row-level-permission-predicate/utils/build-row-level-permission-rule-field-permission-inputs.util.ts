/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type FlatFieldPermission } from 'src/engine/metadata-modules/flat-field-permission/types/flat-field-permission.type';
import { type FieldPermissionInput } from 'src/engine/metadata-modules/object-permission/dtos/upsert-field-permissions.input';
import { type RowLevelPermissionRuleFieldRestrictions } from 'src/engine/metadata-modules/row-level-permission-predicate/utils/split-row-level-permission-rule-field-restrictions.util';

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
  isCurrentlyRestricted,
}: {
  fieldMetadataIds: string[] | undefined;
  fieldMetadataId: string;
  isCurrentlyRestricted: boolean;
}): false | null => {
  if (!isDefined(fieldMetadataIds)) {
    return isCurrentlyRestricted ? false : null;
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
      // The rule's rows on other groups are cleared below, so a restriction held on any of them is carried over
      const isRestrictedByRule = (
        fieldMetadataId: string,
        permission: 'canReadFieldValue' | 'canUpdateFieldValue',
      ) =>
        existingOfRule.some(
          (fieldPermission) =>
            fieldPermission.fieldMetadataId === fieldMetadataId &&
            fieldPermission[permission] === false,
        );

      const fieldMetadataIds = [
        ...new Set([
          ...existingOfRule.map(({ fieldMetadataId }) => fieldMetadataId),
          ...(unreadableFieldMetadataIds ?? []),
          ...(uneditableFieldMetadataIds ?? []),
        ]),
      ];

      const rootGroupFieldPermissions = fieldMetadataIds.map(
        (fieldMetadataId) => ({
          objectMetadataId,
          fieldMetadataId,
          rowLevelPermissionPredicateGroupId: rootPredicateGroupId,
          canReadFieldValue: toRestriction({
            fieldMetadataIds: unreadableFieldMetadataIds,
            fieldMetadataId,
            isCurrentlyRestricted: isRestrictedByRule(
              fieldMetadataId,
              'canReadFieldValue',
            ),
          }),
          canUpdateFieldValue: toRestriction({
            fieldMetadataIds: uneditableFieldMetadataIds,
            fieldMetadataId,
            isCurrentlyRestricted: isRestrictedByRule(
              fieldMetadataId,
              'canUpdateFieldValue',
            ),
          }),
        }),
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
