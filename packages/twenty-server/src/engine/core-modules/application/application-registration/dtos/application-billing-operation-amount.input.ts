import { Field, InputType, Int } from '@nestjs/graphql';

import {
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MAX_APPLICATION_BILLING_OPERATION_CREDITS_PER_UNIT_MICRO } from 'twenty-shared/application';

@InputType()
export class ApplicationBillingOperationAmountInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  operation: string;

  @Field(() => Int)
  @IsInt()
  @Min(0)
  @Max(MAX_APPLICATION_BILLING_OPERATION_CREDITS_PER_UNIT_MICRO)
  creditsPerUnitMicro: number;
}
