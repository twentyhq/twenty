import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { getRuleConditionFilters } from '@/settings/roles/role-permissions/rule-conditions/utils/getRuleConditionFilters';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const NAME_FIELD = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: getMockObjectMetadataItemOrThrow('company'),
  fieldName: 'name',
});

const METADATA = {
  objectUniversalIdentifier: 'company',
  fieldMetadataIdByUniversalIdentifier: new Map([
    [NAME_FIELD.universalIdentifier, NAME_FIELD.id],
  ]),
  filterableFieldMetadataItems: [NAME_FIELD],
};

const NAME_PREDICATE = {
  universalIdentifier: 'name-predicate',
  fieldUniversalIdentifier: NAME_FIELD.universalIdentifier,
  operand: RowLevelPermissionPredicateOperand.CONTAINS,
  value: 'Acme',
};

describe('getRuleConditionFilters', () => {
  it('should give the filters and groups of a rule, by field metadata id', () => {
    const { recordFilters, recordFilterGroups } = getRuleConditionFilters({
      ...METADATA,
      rule: {
        universalIdentifier: 'rule',
        predicateGroups: [
          {
            universalIdentifier: 'group',
            logicalOperator:
              RowLevelPermissionPredicateGroupLogicalOperator.AND,
            predicates: [NAME_PREDICATE],
          },
        ],
      },
    });

    expect(recordFilterGroups).toMatchObject([{ id: 'group' }]);
    expect(recordFilters).toMatchObject([
      {
        id: 'name-predicate',
        fieldMetadataId: NAME_FIELD.id,
        value: 'Acme',
        recordFilterGroupId: 'group',
      },
    ]);
  });

  it('should leave out the conditions the editor cannot show', () => {
    expect(
      getRuleConditionFilters({
        ...METADATA,
        rule: {
          universalIdentifier: 'rule',
          predicates: [
            { ...NAME_PREDICATE, relationFieldUniversalIdentifier: 'owner' },
            { ...NAME_PREDICATE, fieldUniversalIdentifier: 'unknown-field' },
          ],
        },
      }).recordFilters,
    ).toEqual([]);
  });

  it('should give nothing without a rule', () => {
    expect(getRuleConditionFilters({ ...METADATA, rule: undefined })).toEqual({
      recordFilters: [],
      recordFilterGroups: [],
    });
  });
});
