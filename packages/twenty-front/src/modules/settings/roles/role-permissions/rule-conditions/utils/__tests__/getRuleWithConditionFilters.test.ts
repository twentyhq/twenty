import { type RowLevelRecordsPermissionsManifest } from 'twenty-shared/application';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { getRuleConditionFilters } from '@/settings/roles/role-permissions/rule-conditions/utils/getRuleConditionFilters';
import { getRuleWithConditionFilters } from '@/settings/roles/role-permissions/rule-conditions/utils/getRuleWithConditionFilters';
import { isDraftRoleDirty } from '@/settings/roles/role/utils/isDraftRoleDirty';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const NAME_FIELD = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: getMockObjectMetadataItemOrThrow('company'),
  fieldName: 'name',
});

const NAME_PREDICATE = {
  universalIdentifier: 'name-predicate',
  fieldUniversalIdentifier: NAME_FIELD.universalIdentifier,
  operand: RowLevelPermissionPredicateOperand.CONTAINS,
  value: 'Acme',
};

const UNMANAGED_PREDICATE = {
  universalIdentifier: 'unmanaged-predicate',
  fieldUniversalIdentifier: NAME_FIELD.universalIdentifier,
  relationFieldUniversalIdentifier: 'owner',
  operand: RowLevelPermissionPredicateOperand.IS_EMPTY,
};

const RULE: RowLevelRecordsPermissionsManifest = {
  universalIdentifier: 'rule',
  canReadRecords: true,
  unreadableFields: ['revenue'],
  predicateGroups: [
    {
      universalIdentifier: 'group',
      logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.AND,
      predicates: [UNMANAGED_PREDICATE, NAME_PREDICATE],
    },
  ],
};

const EDITOR = {
  objectUniversalIdentifier: 'company',
  filterableFieldMetadataItems: [NAME_FIELD],
};

const FILTERS = getRuleConditionFilters({
  ...EDITOR,
  rule: RULE,
  fieldMetadataIdByUniversalIdentifier: new Map([
    [NAME_FIELD.universalIdentifier, NAME_FIELD.id],
  ]),
});

const getUpdatedRule = (filters: typeof FILTERS) =>
  getRuleWithConditionFilters({
    ...EDITOR,
    ...filters,
    rule: RULE,
    fieldUniversalIdentifierById: new Map([
      [NAME_FIELD.id, NAME_FIELD.universalIdentifier],
    ]),
  });

const buildRole = (rule: RowLevelRecordsPermissionsManifest) => ({
  universalIdentifier: 'role',
  label: 'Sales',
  recordsPermissions: {
    objects: [
      {
        objectUniversalIdentifier: 'company',
        rowLevelRecordsPermissions: [rule],
      },
    ],
  },
});

describe('getRuleWithConditionFilters', () => {
  it('should not change the role when a rule is only opened', () => {
    expect(
      isDraftRoleDirty({
        draftRole: buildRole(getUpdatedRule(FILTERS)),
        savedRole: buildRole(RULE),
      }),
    ).toBe(false);
  });

  it('should keep the conditions the editor cannot show when a filter is removed', () => {
    expect(
      getUpdatedRule({ ...FILTERS, recordFilters: [] }).predicateGroups?.[0]
        .predicates,
    ).toMatchObject([UNMANAGED_PREDICATE]);
  });

  it('should drop the field restrictions along with the last group, which holds them', () => {
    const rule = getUpdatedRule({ recordFilters: [], recordFilterGroups: [] });

    expect(rule).not.toHaveProperty('unreadableFields');
    expect(rule.canReadRecords).toBe(true);
  });
});
