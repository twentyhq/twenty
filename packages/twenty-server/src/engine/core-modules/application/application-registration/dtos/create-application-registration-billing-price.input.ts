import { Field, InputType } from '@nestjs/graphql';

import { IsUUID } from 'class-validator';

import { ApplicationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-price.input';

@InputType()
export class CreateApplicationRegistrationBillingPriceInput extends ApplicationBillingPriceInput {
  @Field()
  @IsUUID()
  applicationRegistrationId: string;
}
