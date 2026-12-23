/* @license Enterprise */

import { Field, Int, ObjectType } from '@nestjs/graphql';

import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';

@ObjectType('BillingPlanApplicationInclusion')
export class BillingPlanApplicationInclusionDTO {
  @Field(() => BillingPlanKey)
  planKey: BillingPlanKey;

  @Field(() => Int)
  includedPerWorkspaceMember: number;

  @Field(() => Int)
  includedPerWorkspace: number;

  @Field(() => Boolean)
  isFullyIncluded: boolean;
}
