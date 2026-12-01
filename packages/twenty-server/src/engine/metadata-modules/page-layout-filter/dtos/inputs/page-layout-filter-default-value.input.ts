import { Field, InputType } from '@nestjs/graphql';

import { IsEnum, IsString } from 'class-validator';
import { ViewFilterOperand } from 'twenty-shared/types';

import { type PageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/page-layout-filter/types/page-layout-filter-default-value.type';

@InputType()
export class PageLayoutFilterDefaultValueInput implements PageLayoutFilterDefaultValue {
  @Field(() => ViewFilterOperand, { nullable: false })
  @IsEnum(ViewFilterOperand)
  operand: ViewFilterOperand;

  @Field(() => String, { nullable: false })
  @IsString()
  value: string;
}
