/* @license Enterprise */

import { type RowLevelPermissionPredicate } from 'twenty-shared/types';

export type WorkspaceMemberBoundPredicate = RowLevelPermissionPredicate & {
  workspaceMemberFieldMetadataId: string;
};

export type RlsWorkspaceMemberPredicates = {
  bound: WorkspaceMemberBoundPredicate[];
  relation: RowLevelPermissionPredicate[];
};
