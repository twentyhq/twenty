import { Field, InputType, OmitType } from '@nestjs/graphql';

import { IsUUID } from 'class-validator';

import { ApplicationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-price.input';

@InputType()
export class CreateApplicationRegistrationBillingPriceInput extends OmitType(
  ApplicationBillingPriceInput,
  ['universalIdentifier'] as const,
) {
  @Field()
  @IsUUID()
  applicationRegistrationId: string;
}
