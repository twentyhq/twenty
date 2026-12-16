import { Field, InputType } from '@nestjs/graphql';

import { IsEnum, IsString } from 'class-validator';
import { ViewFilterOperand } from 'twenty-shared/types';

@InputType()
export class PageLayoutFilterDefaultValueInput {
  @Field(() => ViewFilterOperand)
  @IsEnum(ViewFilterOperand)
  operand: ViewFilterOperand;

  @Field()
  @IsString()
  value: string;
}
