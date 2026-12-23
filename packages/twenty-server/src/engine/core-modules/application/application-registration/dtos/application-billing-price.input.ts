import { Field, InputType, Int } from '@nestjs/graphql';

import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  APPLICATION_BILLING_PRICE_UNITS,
  type ApplicationBillingPrice,
  MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS,
  MAX_APPLICATION_BILLING_PRICE_TRIAL_PERIOD_DAYS,
} from 'twenty-shared/application';

import { ApplicationBillingPriceUnitEnum } from 'src/engine/core-modules/application/dtos/application-billing-price-unit.enum';

@InputType()
export class ApplicationBillingPriceInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  label: string;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  @Max(MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS)
  amountCents: number;

  @Field(() => ApplicationBillingPriceUnitEnum, { nullable: true })
  @IsIn(APPLICATION_BILLING_PRICE_UNITS)
  @IsOptional()
  per?: NonNullable<ApplicationBillingPrice['per']>;

  @Field(() => Int, { nullable: true })
  @IsInt()
  @Min(0)
  @IsOptional()
  freeQuantity?: number;

  @Field(() => Int, { nullable: true })
  @IsInt()
  @Min(0)
  @Max(MAX_APPLICATION_BILLING_PRICE_TRIAL_PERIOD_DAYS)
  @IsOptional()
  trialPeriodDays?: number;
}
