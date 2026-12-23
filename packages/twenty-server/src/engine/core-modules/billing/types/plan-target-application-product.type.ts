/* @license Enterprise */

import { type TargetApplicationProduct } from 'src/engine/core-modules/billing/types/target-application-product.type';

export type PlanTargetApplicationProduct = Omit<
  TargetApplicationProduct,
  'unitCount'
> & {
  quantity: number;
};
