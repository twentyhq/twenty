/* @license Enterprise */

import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

export const RLS_NONE_OF_OPERANDS: RowLevelPermissionPredicateOperand[] = [
  RowLevelPermissionPredicateOperand.IS_NOT,
  RowLevelPermissionPredicateOperand.DOES_NOT_CONTAIN,
];
