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

  // Omitted, the stored prices are left untouched.
  @Field(() => [ApplicationBillingPriceInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_APPLICATION_REGISTRATION_BILLING_PRICES)
  @ValidateNested({ each: true })
  @Type(() => ApplicationBillingPriceInput)
  billingPrices?: ApplicationBillingPriceInput[];

  // Omitted, the stored amounts are left untouched; an operation left out of the list has no amount.
  @Field(() => [ApplicationBillingOperationAmountInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_APPLICATION_REGISTRATION_BILLING_OPERATION_AMOUNTS)
  @ValidateNested({ each: true })
  @Type(() => ApplicationBillingOperationAmountInput)
  billingOperationAmounts?: ApplicationBillingOperationAmountInput[];
}
