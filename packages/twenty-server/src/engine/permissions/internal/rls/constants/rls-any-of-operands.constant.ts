/* @license Enterprise */

import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

// Operands a list of member values satisfies as soon as one value matches
export const RLS_ANY_OF_OPERANDS: RowLevelPermissionPredicateOperand[] = [
  RowLevelPermissionPredicateOperand.IS,
  RowLevelPermissionPredicateOperand.CONTAINS,
];
