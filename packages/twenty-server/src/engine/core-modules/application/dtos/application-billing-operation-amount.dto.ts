import { Field, Int, ObjectType } from '@nestjs/graphql';

import { ApplicationBillingOperationAmountStatus } from 'src/engine/core-modules/application/dtos/application-billing-operation-amount-status.enum';

@ObjectType('ApplicationBillingOperationAmount')
export class ApplicationBillingOperationAmountDTO {
  @Field()
  operation: string;

  @Field()
  label: string;

  // Null until the developer sets an amount: the application then sends its own
  @Field(() => Int, { nullable: true })
  creditsPerUnitMicro: number | null;

  @Field(() => ApplicationBillingOperationAmountStatus)
  status: ApplicationBillingOperationAmountStatus;
}
