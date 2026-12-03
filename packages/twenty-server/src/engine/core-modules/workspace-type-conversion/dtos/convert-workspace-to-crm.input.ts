import { ArgsType, Field } from '@nestjs/graphql';

import { IsEnum } from 'class-validator';

import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';

@ArgsType()
export class ConvertWorkspaceToCrmInput {
  @Field(() => BillingPlanKey)
  @IsEnum(BillingPlanKey)
  planKey: BillingPlanKey;
}
