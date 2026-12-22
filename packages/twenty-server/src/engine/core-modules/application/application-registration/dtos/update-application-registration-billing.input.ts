import { Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsUUID,
  ValidateNested,
} from 'class-validator';

import { MAX_APPLICATION_REGISTRATION_BILLING_PRICES } from 'src/engine/core-modules/application/application-registration/constants/max-application-registration-billing-prices.constant';
import { ApplicationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-price.input';

@InputType()
export class UpdateApplicationRegistrationBillingInput {
  @IsNotEmpty()
  @Field()
  @IsUUID()
  id: string;

  @Field(() => [ApplicationBillingPriceInput])
  @IsArray()
  @ArrayMaxSize(MAX_APPLICATION_REGISTRATION_BILLING_PRICES)
  @ValidateNested({ each: true })
  @Type(() => ApplicationBillingPriceInput)
  billingPrices: ApplicationBillingPriceInput[];
}
