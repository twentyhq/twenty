import { Field, Float, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { PageLayoutFilterDefaultValueInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/page-layout-filter-default-value.input';
import { type PageLayoutFilterType as StoredPageLayoutFilterType } from 'src/engine/metadata-modules/page-layout-filter/entities/page-layout-filter.entity';
import { PageLayoutFilterType } from 'src/engine/metadata-modules/page-layout-filter/enums/page-layout-filter-type.enum';

@InputType()
export class UpdatePageLayoutFilterInput {
  @Field(() => UUIDScalarType)
  @IsUUID()
  id: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  label: string;

  @Field(() => Float)
  @IsNumber()
  position: number;

  @Field(() => PageLayoutFilterType)
  @IsEnum(PageLayoutFilterType)
  type: StoredPageLayoutFilterType;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  icon?: string | null;

  @Field(() => PageLayoutFilterDefaultValueInput, { nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => PageLayoutFilterDefaultValueInput)
  defaultValue?: PageLayoutFilterDefaultValueInput | null;
}
