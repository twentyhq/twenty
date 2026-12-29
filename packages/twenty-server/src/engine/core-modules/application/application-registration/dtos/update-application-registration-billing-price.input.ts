import { Field, InputType } from '@nestjs/graphql';

import { IsUUID } from 'class-validator';

import { CreateApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/create-application-registration-billing-price.input';

@InputType()
export class UpdateApplicationRegistrationBillingPriceInput extends CreateApplicationRegistrationBillingPriceInput {
  @Field()
  @IsUUID()
  universalIdentifier: string;
}
