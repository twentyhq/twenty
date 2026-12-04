/* @license Enterprise */

import { type RowLevelPermissionPredicate } from 'twenty-shared/types';

export type WorkspaceMemberBoundPredicate = RowLevelPermissionPredicate & {
  workspaceMemberFieldMetadataId: string;
};

export type RolesRowLevelRulesSummary = {
  workspaceMemberBoundPredicates: WorkspaceMemberBoundPredicate[];
  workspaceMemberRelationPredicates: RowLevelPermissionPredicate[];
  objectMetadataIdsRestrictedByRlsRule: Set<string>;
};
