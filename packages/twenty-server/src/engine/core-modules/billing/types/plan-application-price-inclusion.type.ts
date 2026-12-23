/* @license Enterprise */

import { type BillingPlanApplicationInclusionDTO } from 'src/engine/core-modules/billing/dtos/billing-plan-application-inclusion.dto';

export type PlanApplicationPriceInclusion =
  BillingPlanApplicationInclusionDTO & {
    applicationUniversalIdentifier: string;
    priceUniversalIdentifier: string;
  };
