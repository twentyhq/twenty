import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { toRowLevelPermissionRuleTrees } from 'src/engine/metadata-modules/role/tools/utils/to-row-level-permission-rule-trees.util';

const ROLE_ID = 'role-id';
const OBJECT_ID = 'opportunity-object-id';
const RULE_ID = 'rule-id';
const NAMES: Record<string, string> = {
  [OBJECT_ID]: 'opportunity',
  'opportunity-id-field-id': 'id',
  'member-teams-field-id': 'opportunityTeamMembers',
  'team-opportunity-field-id': 'opportunity',
  'amount-field-id': 'amount',
};

describe('toRowLevelPermissionRuleTrees', () => {
  it('should nest groups and predicates under their rule, with names and hidden fields', () => {
    const [ruleTree] = toRowLevelPermissionRuleTrees({
      rules: [
        {
          id: RULE_ID,
          universalIdentifier: RULE_ID,
          objectMetadataId: OBJECT_ID,
          canReadRecords: true,
          canCreateRecords: false,
          canUpdateRecords: false,
          canSoftDeleteRecords: false,
          canDestroyRecords: false,
        },
      ],
      predicateGroups: [
        {
          id: 'root-group-id',
          universalIdentifier: 'root-group-id',
          roleId: ROLE_ID,
          objectMetadataId: OBJECT_ID,
          rowLevelPermissionRuleId: RULE_ID,
          parentRowLevelPermissionPredicateGroupId: null,
          logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.OR,
          positionInRowLevelPermissionPredicateGroup: 0,
          canReadRecords: true,
          canUpdateRecords: false,
          canSoftDeleteRecords: false,
          canDestroyRecords: false,
        },
      ],
      predicates: [
        {
          id: 'predicate-id',
          universalIdentifier: 'predicate-id',
          roleId: ROLE_ID,
          objectMetadataId: OBJECT_ID,
          rowLevelPermissionRuleId: RULE_ID,
          rowLevelPermissionPredicateGroupId: 'root-group-id',
          fieldMetadataId: 'opportunity-id-field-id',
          operand: RowLevelPermissionPredicateOperand.IS,
          value: null,
          workspaceMemberRelationFieldMetadataId: 'member-teams-field-id',
          workspaceMemberFieldMetadataId: 'team-opportunity-field-id',
          positionInRowLevelPermissionPredicateGroup: 0,
        },
      ],
      ruleFieldPermissions: [
        {
          id: 'field-permission-id',
          roleId: ROLE_ID,
          objectMetadataId: OBJECT_ID,
          fieldMetadataId: 'amount-field-id',
          rowLevelPermissionPredicateGroupId: 'root-group-id',
          canReadFieldValue: false,
          canUpdateFieldValue: null,
        },
      ],
      findObjectName: (id) => NAMES[id],
      findFieldName: (id) => NAMES[id],
    });

    expect(ruleTree).toEqual({
      id: RULE_ID,
      objectMetadataId: OBJECT_ID,
      objectName: 'opportunity',
      canReadRecords: true,
      canCreateRecords: false,
      canUpdateRecords: false,
      canSoftDeleteRecords: false,
      canDestroyRecords: false,
      predicates: [],
      predicateGroups: [
        {
          id: 'root-group-id',
          logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.OR,
          position: 0,
          predicateGroups: [],
          predicates: [
            {
              id: 'predicate-id',
              fieldMetadataId: 'opportunity-id-field-id',
              fieldName: 'id',
              operand: RowLevelPermissionPredicateOperand.IS,
              workspaceMemberFieldMetadataId: 'team-opportunity-field-id',
              workspaceMemberFieldName: 'opportunity',
              workspaceMemberRelationFieldMetadataId: 'member-teams-field-id',
              workspaceMemberRelationFieldName: 'opportunityTeamMembers',
              position: 0,
            },
          ],
        },
      ],
      fieldPermissions: [
        {
          rowLevelPermissionPredicateGroupId: 'root-group-id',
          fieldMetadataId: 'amount-field-id',
          fieldName: 'amount',
          canReadFieldValue: false,
          canUpdateFieldValue: null,
        },
      ],
    });
  });
});
