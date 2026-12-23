/* @license Enterprise */

import { Field, ObjectType } from '@nestjs/graphql';

import { ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';
import { BillingPlanApplicationInclusionDTO } from 'src/engine/core-modules/billing/dtos/billing-plan-application-inclusion.dto';

@ObjectType('BillingPlanApplicationPrice')
export class BillingPlanApplicationPriceDTO {
  @Field(() => String)
  applicationUniversalIdentifier: string;

  @Field(() => String)
  applicationName: string;

  @Field(() => ApplicationBillingPriceDTO)
  price: ApplicationBillingPriceDTO;

  @Field(() => [BillingPlanApplicationInclusionDTO])
  planInclusions: BillingPlanApplicationInclusionDTO[];
}
