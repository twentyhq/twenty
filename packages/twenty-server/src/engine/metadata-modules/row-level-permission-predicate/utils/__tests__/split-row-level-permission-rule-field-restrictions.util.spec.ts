/* @license Enterprise */

import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { splitRowLevelPermissionRuleFieldRestrictions } from 'src/engine/metadata-modules/row-level-permission-predicate/utils/split-row-level-permission-rule-field-restrictions.util';

const RULE_ID = '11111111-1111-4111-8111-111111111111';
const GROUP_ID = '22222222-2222-4222-8222-222222222222';
const NAME_FIELD_ID = '33333333-3333-4333-8333-333333333333';
const AMOUNT_FIELD_ID = '44444444-4444-4444-8444-444444444444';

const predicate = {
  fieldMetadataId: NAME_FIELD_ID,
  operand: RowLevelPermissionPredicateOperand.IS_NOT_EMPTY,
};

describe('splitRowLevelPermissionRuleFieldRestrictions', () => {
  it('should leave a rule without field restrictions as it is, with an id', () => {
    const { rules, fieldRestrictions } =
      splitRowLevelPermissionRuleFieldRestrictions([
        { canReadRecords: true, predicates: [predicate] },
      ]);

    expect(fieldRestrictions).toEqual([]);
    expect(rules).toEqual([
      {
        id: expect.any(String),
        canReadRecords: true,
        predicates: [predicate],
      },
    ]);
  });

  it('should wrap top-level predicates in a root AND group when the rule has none', () => {
    const { rules, fieldRestrictions } =
      splitRowLevelPermissionRuleFieldRestrictions([
        {
          id: RULE_ID,
          canReadRecords: true,
          predicates: [predicate],
          unreadableFieldMetadataIds: [AMOUNT_FIELD_ID],
        },
      ]);

    expect(rules).toEqual([
      {
        id: RULE_ID,
        canReadRecords: true,
        predicates: [],
        predicateGroups: [
          {
            id: expect.any(String),
            logicalOperator:
              RowLevelPermissionPredicateGroupLogicalOperator.AND,
            predicates: [predicate],
          },
        ],
      },
    ]);
    expect(fieldRestrictions).toEqual([
      {
        rowLevelPermissionRuleId: RULE_ID,
        rootPredicateGroupId: rules[0].predicateGroups?.[0].id,
        unreadableFieldMetadataIds: [AMOUNT_FIELD_ID],
        uneditableFieldMetadataIds: undefined,
      },
    ]);
  });

  it('should attach field restrictions to the first root group when the rule has one', () => {
    const { rules, fieldRestrictions } =
      splitRowLevelPermissionRuleFieldRestrictions([
        {
          id: RULE_ID,
          predicates: [predicate],
          predicateGroups: [
            {
              id: GROUP_ID,
              logicalOperator:
                RowLevelPermissionPredicateGroupLogicalOperator.OR,
              predicates: [predicate],
            },
          ],
          uneditableFieldMetadataIds: [],
        },
      ]);

    expect(rules[0].predicates).toEqual([predicate]);
    expect(rules[0].predicateGroups?.map(({ id }) => id)).toEqual([GROUP_ID]);
    expect(fieldRestrictions[0].rootPredicateGroupId).toBe(GROUP_ID);
    expect(fieldRestrictions[0].uneditableFieldMetadataIds).toEqual([]);
  });
});
