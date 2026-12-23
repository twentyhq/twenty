import { Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';

import { MAX_APPLICATION_REGISTRATION_BILLING_PRICES } from 'src/engine/core-modules/application/application-registration/constants/max-application-registration-billing-prices.constant';
import { MAX_APPLICATION_REGISTRATION_BILLING_OPERATION_AMOUNTS } from 'src/engine/core-modules/application/application-registration/constants/max-application-registration-billing-operation-amounts.constant';
import { ApplicationBillingOperationAmountInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-operation-amount.input';
import { ApplicationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-price.input';

@InputType()
export class UpdateApplicationRegistrationBillingInput {
  @IsNotEmpty()
  @Field()
  @IsUUID()
  id: string;

  @Field(() => [ApplicationBillingPriceInput], {
    nullable: true,
    deprecationReason:
      'Use createApplicationRegistrationBillingPrice, updateApplicationRegistrationBillingPrice and deleteApplicationRegistrationBillingPrice instead.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_APPLICATION_REGISTRATION_BILLING_PRICES)
  @ValidateNested({ each: true })
  @Type(() => ApplicationBillingPriceInput)
  billingPrices?: ApplicationBillingPriceInput[];

  // The list replaces the stored amounts: an operation left out of it has no amount.
  @Field(() => [ApplicationBillingOperationAmountInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_APPLICATION_REGISTRATION_BILLING_OPERATION_AMOUNTS)
  @ValidateNested({ each: true })
  @Type(() => ApplicationBillingOperationAmountInput)
  billingOperationAmounts?: ApplicationBillingOperationAmountInput[];
}
