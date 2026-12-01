import { Field, Float, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { PageLayoutFilterDefaultValueInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/page-layout-filter-default-value.input';

@InputType()
export class CreatePageLayoutFilterInput {
  @Field(() => UUIDScalarType, { nullable: false })
  @IsUUID()
  @IsNotEmpty()
  pageLayoutId: string;

  @Field(() => UUIDScalarType, { nullable: false })
  @IsUUID()
  @IsNotEmpty()
  fieldMetadataId: string;

  @Field({ nullable: false })
  @IsString()
  @IsNotEmpty()
  label: string;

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
