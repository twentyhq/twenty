import { Field, ObjectType } from '@nestjs/graphql';

import { ViewFilterOperand } from 'twenty-shared/types';

import { type PageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/page-layout-filter/types/page-layout-filter-default-value.type';

@ObjectType('PageLayoutFilterDefaultValue')
export class PageLayoutFilterDefaultValueDTO implements PageLayoutFilterDefaultValue {
  @Field(() => ViewFilterOperand, { nullable: false })
  operand: ViewFilterOperand;

  @Field(() => String, { nullable: false })
  value: string;
}
