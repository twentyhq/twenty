import { Field, InputType } from '@nestjs/graphql';

import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { ViewFilterOperand } from 'twenty-shared/types';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@InputType()
export class PageFilterValueInput {
  @Field(() => UUIDScalarType)
  @IsUUID()
  pageLayoutFilterId: string;

  @Field(() => ViewFilterOperand)
  @IsEnum(ViewFilterOperand)
  operand: ViewFilterOperand;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  value?: string | null;
}
