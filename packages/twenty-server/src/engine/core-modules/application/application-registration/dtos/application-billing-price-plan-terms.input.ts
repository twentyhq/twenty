import { Field, InputType, Int } from '@nestjs/graphql';

import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS } from 'twenty-shared/application';

import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';

@InputType()
export class ApplicationBillingPricePlanTermsInput {
  @Field(() => BillingPlanKey)
  @IsEnum(BillingPlanKey)
  planKey: BillingPlanKey;

  @Field(() => Int)
  @IsInt()
  @Min(0)
  @Max(MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS)
  amountCents: number;

  @Field(() => Int, { nullable: true })
  @IsInt()
  @Min(0)
  @IsOptional()
  freeQuantity?: number;
}
