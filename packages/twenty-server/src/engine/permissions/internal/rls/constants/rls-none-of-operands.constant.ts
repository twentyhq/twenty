/* @license Enterprise */

import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

// Operands a list of member values satisfies only when no value matches
export const RLS_NONE_OF_OPERANDS: RowLevelPermissionPredicateOperand[] = [
  RowLevelPermissionPredicateOperand.IS_NOT,
  RowLevelPermissionPredicateOperand.DOES_NOT_CONTAIN,
];
