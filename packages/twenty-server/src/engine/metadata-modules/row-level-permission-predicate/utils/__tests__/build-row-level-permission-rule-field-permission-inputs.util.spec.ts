/* @license Enterprise */

import { buildRowLevelPermissionRuleFieldPermissionInputs } from 'src/engine/metadata-modules/row-level-permission-predicate/utils/build-row-level-permission-rule-field-permission-inputs.util';

const OBJECT_ID = '00000000-0000-4000-8000-000000000000';
const RULE_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_RULE_ID = '11111111-1111-4111-8111-999999999999';
const ROOT_GROUP_ID = '22222222-2222-4222-8222-222222222222';
const OLD_GROUP_ID = '22222222-2222-4222-8222-999999999999';
const AMOUNT_FIELD_ID = '44444444-4444-4444-8444-444444444444';
const STAGE_FIELD_ID = '55555555-5555-4555-8555-555555555555';

type ExistingFieldPermission = Parameters<
  typeof buildRowLevelPermissionRuleFieldPermissionInputs
>[0]['existingFieldPermissions'][number];

const existingFieldPermission = (
  overrides: Partial<ExistingFieldPermission>,
): ExistingFieldPermission => ({
  fieldMetadataId: AMOUNT_FIELD_ID,
  rowLevelPermissionRuleId: RULE_ID,
  rowLevelPermissionPredicateGroupId: ROOT_GROUP_ID,
  canReadFieldValue: false,
  canUpdateFieldValue: null,
  ...overrides,
});

describe('buildRowLevelPermissionRuleFieldPermissionInputs', () => {
  it('should hide and lock the listed fields on the root group', () => {
    expect(
      buildRowLevelPermissionRuleFieldPermissionInputs({
        objectMetadataId: OBJECT_ID,
        fieldRestrictions: [
          {
            rowLevelPermissionRuleId: RULE_ID,
            rootPredicateGroupId: ROOT_GROUP_ID,
            unreadableFieldMetadataIds: [AMOUNT_FIELD_ID],
            uneditableFieldMetadataIds: [STAGE_FIELD_ID],
          },
        ],
        existingFieldPermissions: [],
      }),
    ).toEqual([
      {
        objectMetadataId: OBJECT_ID,
        fieldMetadataId: AMOUNT_FIELD_ID,
        rowLevelPermissionPredicateGroupId: ROOT_GROUP_ID,
        canReadFieldValue: false,
        canUpdateFieldValue: null,
      },
      {
        objectMetadataId: OBJECT_ID,
        fieldMetadataId: STAGE_FIELD_ID,
        rowLevelPermissionPredicateGroupId: ROOT_GROUP_ID,
        canReadFieldValue: null,
        canUpdateFieldValue: false,
      },
    ]);
  });

  it('should clear a field no longer listed and keep the side that was omitted', () => {
    expect(
      buildRowLevelPermissionRuleFieldPermissionInputs({
        objectMetadataId: OBJECT_ID,
        fieldRestrictions: [
          {
            rowLevelPermissionRuleId: RULE_ID,
            rootPredicateGroupId: ROOT_GROUP_ID,
            unreadableFieldMetadataIds: [],
          },
        ],
        existingFieldPermissions: [
          existingFieldPermission({}),
          existingFieldPermission({
            fieldMetadataId: STAGE_FIELD_ID,
            canReadFieldValue: null,
            canUpdateFieldValue: false,
          }),
          existingFieldPermission({ rowLevelPermissionRuleId: OTHER_RULE_ID }),
        ],
      }),
    ).toEqual([
      {
        objectMetadataId: OBJECT_ID,
        fieldMetadataId: AMOUNT_FIELD_ID,
        rowLevelPermissionPredicateGroupId: ROOT_GROUP_ID,
        canReadFieldValue: null,
        canUpdateFieldValue: null,
      },
      {
        objectMetadataId: OBJECT_ID,
        fieldMetadataId: STAGE_FIELD_ID,
        rowLevelPermissionPredicateGroupId: ROOT_GROUP_ID,
        canReadFieldValue: null,
        canUpdateFieldValue: false,
      },
    ]);
  });

  it('should move a field permission held by another group of the rule to the root group', () => {
    expect(
      buildRowLevelPermissionRuleFieldPermissionInputs({
        objectMetadataId: OBJECT_ID,
        fieldRestrictions: [
          {
            rowLevelPermissionRuleId: RULE_ID,
            rootPredicateGroupId: ROOT_GROUP_ID,
            unreadableFieldMetadataIds: [AMOUNT_FIELD_ID],
          },
        ],
        existingFieldPermissions: [
          existingFieldPermission({
            rowLevelPermissionPredicateGroupId: OLD_GROUP_ID,
          }),
        ],
      }),
    ).toEqual([
      {
        objectMetadataId: OBJECT_ID,
        fieldMetadataId: AMOUNT_FIELD_ID,
        rowLevelPermissionPredicateGroupId: ROOT_GROUP_ID,
        canReadFieldValue: false,
        canUpdateFieldValue: null,
      },
      {
        objectMetadataId: OBJECT_ID,
        fieldMetadataId: AMOUNT_FIELD_ID,
        rowLevelPermissionPredicateGroupId: OLD_GROUP_ID,
        canReadFieldValue: null,
        canUpdateFieldValue: null,
      },
    ]);
  });

  it('should keep a field hidden on another root group when only its lock is listed', () => {
    expect(
      buildRowLevelPermissionRuleFieldPermissionInputs({
        objectMetadataId: OBJECT_ID,
        fieldRestrictions: [
          {
            rowLevelPermissionRuleId: RULE_ID,
            rootPredicateGroupId: ROOT_GROUP_ID,
            uneditableFieldMetadataIds: [AMOUNT_FIELD_ID],
          },
        ],
        existingFieldPermissions: [
          existingFieldPermission({
            canReadFieldValue: null,
            canUpdateFieldValue: false,
          }),
          existingFieldPermission({
            rowLevelPermissionPredicateGroupId: OLD_GROUP_ID,
            canReadFieldValue: false,
            canUpdateFieldValue: null,
          }),
        ],
      }),
    ).toEqual([
      {
        objectMetadataId: OBJECT_ID,
        fieldMetadataId: AMOUNT_FIELD_ID,
        rowLevelPermissionPredicateGroupId: ROOT_GROUP_ID,
        canReadFieldValue: false,
        canUpdateFieldValue: false,
      },
      {
        objectMetadataId: OBJECT_ID,
        fieldMetadataId: AMOUNT_FIELD_ID,
        rowLevelPermissionPredicateGroupId: OLD_GROUP_ID,
        canReadFieldValue: null,
        canUpdateFieldValue: null,
      },
    ]);
  });
});
