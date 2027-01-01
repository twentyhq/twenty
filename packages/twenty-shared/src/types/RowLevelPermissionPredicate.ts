/* @license Enterprise */

import { type RowLevelPermissionPredicateOperand } from '@/types/RowLevelPermissionPredicateOperand';
import { type RowLevelPermissionPredicateValue } from '@/types/RowLevelPermissionPredicateValue';

export type RowLevelPermissionPredicate = {
  id: string;
  universalIdentifier: string;
  fieldMetadataId: string;
  relationFieldMetadataId?: string | null;
  objectMetadataId: string;
  operand: RowLevelPermissionPredicateOperand;
  value: RowLevelPermissionPredicateValue;
  subFieldName: string | null;
  rowLevelPermissionPredicateGroupId: string | null;
  workspaceMemberFieldMetadataId: string | null;
  workspaceMemberSubFieldName: string | null;
  workspaceMemberRelationFieldMetadataId?: string | null;
  workspaceMemberRelationFilterFieldMetadataId?: string | null;
  workspaceMemberRelationFilterValues?: string[] | null;
  roleId: string;
};
