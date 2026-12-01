import { Field, Float, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

import { PageLayoutFilterDefaultValueInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/page-layout-filter-default-value.input';

@InputType()
export class UpdatePageLayoutFilterInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  label?: string;

  @Field(() => String, { nullable: true })
  @IsString()
  @IsOptional()
  icon?: string | null;

  @Field(() => Float, { nullable: true })
  @IsNumber()
  @IsOptional()
  position?: number;

  @Field(() => PageLayoutFilterDefaultValueInput, { nullable: true })
  @Type(() => PageLayoutFilterDefaultValueInput)
  @ValidateNested()
  @IsOptional()
  defaultValue?: PageLayoutFilterDefaultValueInput | null;
}
