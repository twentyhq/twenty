/* @license Enterprise */

import { gql } from '@apollo/client';

export const ROW_LEVEL_PERMISSION_PREDICATE_GROUP_FRAGMENT = gql`
  fragment RowLevelPermissionPredicateGroupFragment on RowLevelPermissionPredicateGroup {
    id
    universalIdentifier
    parentRowLevelPermissionPredicateGroupId
    logicalOperator
    positionInRowLevelPermissionPredicateGroup
    rowLevelPermissionRuleId
    canReadRecords
    canUpdateRecords
    canSoftDeleteRecords
    canDestroyRecords
    roleId
    objectMetadataId
  }
`;
