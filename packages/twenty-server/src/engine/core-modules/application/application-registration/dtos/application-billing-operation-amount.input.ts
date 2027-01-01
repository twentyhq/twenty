import { Field, InputType, Int } from '@nestjs/graphql';

import {
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  MAX_APPLICATION_BILLING_OPERATION_CREDITS_PER_UNIT_MICRO,
  MAX_APPLICATION_BILLING_OPERATION_NAME_LENGTH,
} from 'twenty-shared/application';

@InputType()
export class ApplicationBillingOperationAmountInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_APPLICATION_BILLING_OPERATION_NAME_LENGTH)
  operation: string;

  @Field(() => Int)
  @IsInt()
  @Min(0)
  @Max(MAX_APPLICATION_BILLING_OPERATION_CREDITS_PER_UNIT_MICRO)
  creditsPerUnitMicro: number;
}
