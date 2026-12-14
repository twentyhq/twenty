/* @license Enterprise */

import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

export const RLS_ANY_OF_OPERANDS: RowLevelPermissionPredicateOperand[] = [
  RowLevelPermissionPredicateOperand.IS,
  RowLevelPermissionPredicateOperand.CONTAINS,
];
