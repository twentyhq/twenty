import { Field, Float, InputType } from '@nestjs/graphql';

import { isUndefined } from '@sniptt/guards';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { type PageLayoutFilterType as StoredPageLayoutFilterType } from 'twenty-shared/types';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { PageLayoutFilterDefaultValueInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/page-layout-filter-default-value.input';
import { UpdatePageLayoutFilterBindingInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/update-page-layout-filter-binding.input';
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

  @Field(() => UUIDScalarType, { nullable: true })
  @IsOptional()
  @IsUUID()
  fieldMetadataId?: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  @IsOptional()
  @IsUUID()
  targetObjectMetadataId?: string | null;

  @Field(() => PageLayoutFilterDefaultValueInput, { nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => PageLayoutFilterDefaultValueInput)
  defaultValue?: PageLayoutFilterDefaultValueInput | null;

  @Field(() => [UpdatePageLayoutFilterBindingInput], { nullable: true })
  @ValidateIf((_filter, value) => !isUndefined(value))
  @IsArray()
  @ArrayUnique((binding: UpdatePageLayoutFilterBindingInput) =>
    binding.pageLayoutWidgetId.toLowerCase(),
  )
  @ValidateNested({ each: true })
  @Type(() => UpdatePageLayoutFilterBindingInput)
  bindings?: UpdatePageLayoutFilterBindingInput[];
}
