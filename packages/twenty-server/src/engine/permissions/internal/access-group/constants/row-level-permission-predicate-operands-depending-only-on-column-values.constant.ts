/* @license Enterprise */

import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

export const ROW_LEVEL_PERMISSION_PREDICATE_OPERANDS_DEPENDING_ONLY_ON_COLUMN_VALUES: RowLevelPermissionPredicateOperand[] =
  [
    RowLevelPermissionPredicateOperand.IS,
    RowLevelPermissionPredicateOperand.IS_NOT,
    RowLevelPermissionPredicateOperand.IS_NOT_NULL,
    RowLevelPermissionPredicateOperand.IS_EMPTY,
    RowLevelPermissionPredicateOperand.IS_NOT_EMPTY,
    RowLevelPermissionPredicateOperand.CONTAINS,
    RowLevelPermissionPredicateOperand.DOES_NOT_CONTAIN,
    RowLevelPermissionPredicateOperand.LESS_THAN_OR_EQUAL,
    RowLevelPermissionPredicateOperand.GREATER_THAN_OR_EQUAL,
    RowLevelPermissionPredicateOperand.IS_BEFORE,
    RowLevelPermissionPredicateOperand.IS_AFTER,
    RowLevelPermissionPredicateOperand.IS_BETWEEN,
  ];
