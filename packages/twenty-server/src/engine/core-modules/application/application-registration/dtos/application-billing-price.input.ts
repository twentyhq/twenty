import { Field, InputType, Int } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  APPLICATION_BILLING_PRICE_UNITS,
  type ApplicationBillingPrice,
  MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS,
} from 'twenty-shared/application';

import { ApplicationBillingPricePlanTermsInput } from 'src/engine/core-modules/application/application-registration/dtos/application-billing-price-plan-terms.input';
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

  // Empty or omitted, every plan bills the fields above
  @Field(() => [ApplicationBillingPricePlanTermsInput], { nullable: true })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ApplicationBillingPricePlanTermsInput)
  @IsOptional()
  planOverrides?: ApplicationBillingPricePlanTermsInput[];
}
