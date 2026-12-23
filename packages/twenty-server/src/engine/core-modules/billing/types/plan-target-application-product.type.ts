/* @license Enterprise */

import { type TargetApplicationProduct } from 'src/engine/core-modules/billing/types/target-application-product.type';

// A target application product under the terms of one plan
export type PlanTargetApplicationProduct = Omit<
  TargetApplicationProduct,
  'unitCount'
> & {
  quantity: number;
};
